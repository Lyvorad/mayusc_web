class MayuscApp {
    constructor() {
        this.currentLanguage = 'en';
        this.isProcessing = false;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupLanguageSelector();
        this.loadUserPreferences();
    }

    setupEventListeners() {
        // Sidebar toggle
        document.getElementById('menu-toggle').addEventListener('click', () => this.toggleSidebar());
        document.getElementById('close-sidebar').addEventListener('click', () => this.closeSidebar());
        document.getElementById('sidebar-overlay').addEventListener('click', () => this.closeSidebar());

        // Text input handling
        const textInput = document.getElementById('text-input');
        textInput.addEventListener('input', (e) => this.handleTextInput(e.target.value));
        textInput.addEventListener('paste', (e) => this.handlePaste(e));

        // Operation buttons
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!e.currentTarget.disabled) {
                    this.handleOperation(e.currentTarget.dataset.operation);
                }
            });
        });

        // Action buttons
        document.getElementById('copy-btn').addEventListener('click', () => this.copyToClipboard());
        document.getElementById('clear-btn').addEventListener('click', () => this.clearAll());

        // Language selectors
        document.getElementById('language-select').addEventListener('change', (e) => this.changeLanguage(e.target.value));
        document.getElementById('header-language').addEventListener('change', (e) => this.changeLanguage(e.target.value));

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));

        // Prevent form submission
        document.addEventListener('submit', (e) => e.preventDefault());
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.getElementById('sidebar-overlay');
        sidebar.classList.toggle('open');
        overlay.classList.toggle('show');
        
        // Add animation to menu toggle
        const menuToggle = document.getElementById('menu-toggle');
        menuToggle.classList.toggle('active');
    }

    closeSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebar-overlay').classList.remove('show');
        document.getElementById('menu-toggle').classList.remove('active');
    }

    handleTextInput(text) {
        const hasText = text.trim().length > 0;
        const charCount = text.length;
        
        // Update character count
        document.getElementById('char-count').textContent = charCount.toLocaleString();
        
        // Enable/disable operation buttons
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.disabled = !hasText || this.isProcessing;
        });

        // Update copy button
        document.getElementById('copy-btn').disabled = !hasText;

        // Auto-save to localStorage
        this.saveToLocalStorage('lastText', text);
    }

    handlePaste(event) {
        // Allow paste to happen, then handle the input
        setTimeout(() => {
            this.handleTextInput(event.target.value);
        }, 0);
    }

    async handleOperation(operation) {
        if (this.isProcessing) return;
        
        const text = document.getElementById('text-input').value.trim();
        
        if (!text) {
            this.showError('Please enter some text first');
            return;
        }

        this.setProcessingState(true);

        try {
            const response = await fetch('/api/v1/process-text', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: text,
                    operation: operation
                })
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
            }

            const result = await response.json();
            document.getElementById('text-output').value = result.processed_text;
            
            // Show success message based on operation
            const operationNames = {
                'lowercase': 'converted to lowercase',
                'uppercase': 'converted to uppercase', 
                'correct': 'corrected with AI'
            };
            this.showSuccess(`Text successfully ${operationNames[operation]}`);

        } catch (error) {
            console.error('Error processing text:', error);
            
            let errorMessage = 'Error processing text. Please try again.';
            if (error.message.includes('timeout')) {
                errorMessage = 'The AI correction service is taking too long. Please try again.';
            } else if (error.message.includes('API error')) {
                errorMessage = 'The correction service is temporarily unavailable.';
            }
            
            this.showError(errorMessage);
        } finally {
            this.setProcessingState(false);
        }
    }

    setProcessingState(processing) {
        this.isProcessing = processing;
        
        // Update all buttons
        const hasText = document.getElementById('text-input').value.trim().length > 0;
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.disabled = processing || !hasText;
        });
        
        // Show/hide loading overlay for AI correction
        if (processing) {
            document.getElementById('loading-overlay').classList.add('show');
        } else {
            document.getElementById('loading-overlay').classList.remove('show');
        }
    }

    async copyToClipboard() {
        const outputText = document.getElementById('text-output').value;
        
        if (!outputText) {
            this.showError('No text to copy');
            return;
        }

        try {
            await navigator.clipboard.writeText(outputText);
            this.showSuccess('Text copied to clipboard!');
        } catch (error) {
            console.error('Error copying text:', error);
            // Fallback for older browsers
            this.fallbackCopyToClipboard(outputText);
        }
    }

    fallbackCopyToClipboard(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            const successful = document.execCommand('copy');
            if (successful) {
                this.showSuccess('Text copied to clipboard!');
            } else {
                throw new Error('Copy command failed');
            }
        } catch (error) {
            console.error('Fallback copy failed:', error);
            this.showError('Failed to copy text. Please select and copy manually.');
        } finally {
            document.body.removeChild(textArea);
        }
    }

    clearAll() {
        if (this.isProcessing) return;
        
        document.getElementById('text-input').value = '';
        document.getElementById('text-output').value = '';
        document.getElementById('char-count').textContent = '0';
        
        // Disable all buttons
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.disabled = true;
        });
        
        document.getElementById('copy-btn').disabled = true;
        
        // Clear localStorage
        this.removeFromLocalStorage('lastText');
        
        this.showSuccess('All fields cleared');
    }

    setupLanguageSelector() {
        // Set initial language from localStorage or default
        const savedLanguage = this.getFromLocalStorage('language') || 'en';
        this.changeLanguage(savedLanguage, false); // false = don't show notification
    }

    changeLanguage(lang, showNotification = true) {
        this.currentLanguage = lang;
        
        // Update both selectors
        document.getElementById('language-select').value = lang;
        document.getElementById('header-language').value = lang;
        
        // Save to localStorage
        this.saveToLocalStorage('language', lang);
        
        // Update UI text based on language
        this.updateUIText(lang);
        
        if (showNotification) {
            this.showSuccess(`Language changed to ${this.getLanguageName(lang)}`);
        }
    }

    updateUIText(lang) {
        const translations = {
            'en': {
                inputLabel: 'Enter your text:',
                inputPlaceholder: 'Type or paste your text here...',
                outputLabel: 'Processed text:',
                outputPlaceholder: 'Your processed text will appear here...',
                lowercase: 'Lowercase',
                uppercase: 'Uppercase',
                aiCorrect: 'AI Correct',
                copy: 'Copy Text',
                clear: 'Clear All',
                processing: 'Processing with AI...',
                characters: 'characters'
            },
            'es': {
                inputLabel: 'Ingresa tu texto:',
                inputPlaceholder: 'Escribe o pega tu texto aquí...',
                outputLabel: 'Texto procesado:',
                outputPlaceholder: 'Tu texto procesado aparecerá aquí...',
                lowercase: 'Minúsculas',
                uppercase: 'Mayúsculas',
                aiCorrect: 'Corrección IA',
                copy: 'Copiar Texto',
                clear: 'Limpiar Todo',
                processing: 'Procesando con IA...',
                characters: 'caracteres'
            },
            'fr': {
                inputLabel: 'Entrez votre texte:',
                inputPlaceholder: 'Tapez ou collez votre texte ici...',
                outputLabel: 'Texte traité:',
                outputPlaceholder: 'Votre texte traité apparaîtra ici...',
                lowercase: 'Minuscules',
                uppercase: 'Majuscules',
                aiCorrect: 'Correction IA',
                copy: 'Copier le texte',
                clear: 'Tout effacer',
                processing: 'Traitement avec IA...',
                characters: 'caractères'
            },
            'de': {
                inputLabel: 'Geben Sie Ihren Text ein:',
                inputPlaceholder: 'Geben Sie Ihren Text hier ein oder fügen Sie ihn ein...',
                outputLabel: 'Verarbeiteter Text:',
                outputPlaceholder: 'Ihr verarbeiteter Text wird hier angezeigt...',
                lowercase: 'Kleinbuchstaben',
                uppercase: 'Großbuchstaben',
                aiCorrect: 'KI-Korrektur',
                copy: 'Text kopieren',
                clear: 'Alles löschen',
                processing: 'Verarbeitung mit KI...',
                characters: 'Zeichen'
            }
        };

        const t = translations[lang] || translations['en'];
        
        // Update labels and placeholders
        document.querySelector('.input-section .section-label').textContent = t.inputLabel;
        document.getElementById('text-input').placeholder = t.inputPlaceholder;
        document.querySelector('.output-section .section-label').textContent = t.outputLabel;
        document.getElementById('text-output').placeholder = t.outputPlaceholder;
        
        // Update button texts
        document.querySelector('[data-operation="lowercase"] .btn-text').textContent = t.lowercase;
        document.querySelector('[data-operation="uppercase"] .btn-text').textContent = t.uppercase;
        document.querySelector('[data-operation="correct"] .btn-text').textContent = t.aiCorrect;
        
        document.getElementById('copy-btn').innerHTML = `<span class="btn-icon">📋</span>${t.copy}`;
        document.getElementById('clear-btn').innerHTML = `<span class="btn-icon">🗑️</span>${t.clear}`;
        
        // Update loading text
        document.querySelector('#loading-overlay p').textContent = t.processing;
        
        // Update character count label
        const charCount = document.getElementById('char-count').textContent;
        document.querySelector('.char-count').innerHTML = `<span id="char-count">${charCount}</span> ${t.characters}`;
    }

    getLanguageName(code) {
        const languages = {
            'en': 'English',
            'es': 'Español',
            'fr': 'Français',
            'de': 'Deutsch'
        };
        return languages[code] || code;
    }

    handleKeyboardShortcuts(event) {
        // Ctrl/Cmd + Enter to process with AI
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            const correctBtn = document.querySelector('[data-operation="correct"]');
            if (!correctBtn.disabled) {
                this.handleOperation('correct');
            }
        }
        
        // Escape to close sidebar
        if (event.key === 'Escape') {
            this.closeSidebar();
        }
        
        // Ctrl/Cmd + K to clear all
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
            event.preventDefault();
            this.clearAll();
        }
    }

    loadUserPreferences() {
        // Load last text if exists
        const lastText = this.getFromLocalStorage('lastText');
        if (lastText) {
            document.getElementById('text-input').value = lastText;
            this.handleTextInput(lastText);
        }
    }

    // LocalStorage helpers
    saveToLocalStorage(key, value) {
        try {
            localStorage.setItem(`mayusc_${key}`, JSON.stringify(value));
        } catch (error) {
            console.warn('Could not save to localStorage:', error);
        }
    }

    getFromLocalStorage(key) {
        try {
            const item = localStorage.getItem(`mayusc_${key}`);
            return item ? JSON.parse(item) : null;
        } catch (error) {
            console.warn('Could not read from localStorage:', error);
            return null;
        }
    }

    removeFromLocalStorage(key) {
        try {
            localStorage.removeItem(`mayusc_${key}`);
        } catch (error) {
            console.warn('Could not remove from localStorage:', error);
        }
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showNotification(message, type) {
        // Remove existing notifications
        document.querySelectorAll('.notification').forEach(notification => {
            notification.remove();
        });

        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add to DOM
        document.body.appendChild(notification);
        
        // Trigger animation
        setTimeout(() => notification.classList.add('show'), 10);
        
        // Remove after delay
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }
}

// Add notification styles dynamically
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 3000;
        transform: translateX(100%);
        opacity: 0;
        transition: all 0.3s ease;
        max-width: 400px;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
    }
    
    .notification.show {
        transform: translateX(0);
        opacity: 1;
    }
    
    .notification-success {
        background: #10b981;
        border-left: 4px solid #059669;
    }
    
    .notification-error {
        background: #ef4444;
        border-left: 4px solid #dc2626;
    }
    
    @media (max-width: 768px) {
        .notification {
            right: 10px;
            left: 10px;
            max-width: none;
        }
    }
`;

// Add menu toggle animation styles
const menuToggleStyles = document.createElement('style');
menuToggleStyles.textContent = `
    .menu-toggle.active span:nth-child(1) {
        transform: rotate(45deg) translate(6px, 6px);
    }
    
    .menu-toggle.active span:nth-child(2) {
        opacity: 0;
    }
    
    .menu-toggle.active span:nth-child(3) {
        transform: rotate(-45deg) translate(6px, -6px);
    }
`;

document.head.appendChild(notificationStyles);
document.head.appendChild(menuToggleStyles);

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MayuscApp();
    
    // Add service worker for PWA (optional)
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered'))
            .catch(error => console.log('SW registration failed'));
    }
});