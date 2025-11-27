class MayuscApp {
    constructor() {
        this.currentLanguage = 'en';
        this.isProcessing = false;
        this.init();
    }

    init() {
        this.loadUserPreferences();
        this.setupEventListeners();
        this.updateUIText();
        this.setupServiceWorker();
    }

    loadUserPreferences() {
        // Cargar tema
        const savedTheme = localStorage.getItem('mayusc_theme') || 'light';
        document.body.setAttribute('data-theme', savedTheme);
        document.getElementById('theme-toggle').checked = savedTheme === 'dark';

        // Cargar idioma
        this.currentLanguage = localStorage.getItem('mayusc_language') || 'en';
        document.getElementById('language-select').value = this.currentLanguage;

        // Cargar último texto
        const lastText = localStorage.getItem('mayusc_lastText');
        if (lastText) {
            document.getElementById('text-input').value = lastText;
            this.handleTextInput(lastText);
        }
    }

    setupEventListeners() {
        // Sidebar
        document.getElementById('menu-toggle').addEventListener('click', () => this.toggleSidebar());
        document.getElementById('sidebar-overlay').addEventListener('click', () => this.closeSidebar());

        // Text input
        document.getElementById('text-input').addEventListener('input', (e) => this.handleTextInput(e.target.value));

        // Botones de operación
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (!e.currentTarget.disabled) {
                    this.handleOperation(e.currentTarget.dataset.operation);
                }
            });
        });

        // Botones de acción
        document.getElementById('copy-btn').addEventListener('click', () => this.copyToClipboard());
        document.getElementById('clear-btn').addEventListener('click', () => this.clearAll());

        // Settings
        document.getElementById('settings-btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.showSettingsModal();
        });

        // Modal settings
        document.getElementById('close-settings').addEventListener('click', () => this.hideSettingsModal());
        document.getElementById('theme-toggle').addEventListener('change', (e) => this.toggleTheme(e.target.checked));
        document.getElementById('language-select').addEventListener('change', (e) => this.changeLanguage(e.target.value));

        // Cerrar modal al hacer clic fuera
        document.getElementById('settings-modal').addEventListener('click', (e) => {
            if (e.target.id === 'settings-modal') {
                this.hideSettingsModal();
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
    }

    toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('sidebar-overlay').classList.toggle('show');
    }

    closeSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebar-overlay').classList.remove('show');
    }

    handleTextInput(text) {
        const hasText = text.trim().length > 0;
        
        // Actualizar contador
        document.getElementById('char-count').textContent = text.length.toLocaleString();
        
        // Habilitar/deshabilitar botones
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.disabled = !hasText || this.isProcessing;
        });
        
        document.getElementById('copy-btn').disabled = !hasText;

        // Guardar en localStorage
        localStorage.setItem('mayusc_lastText', text);
    }

    async handleOperation(operation) {
        if (this.isProcessing) return;
        
        const text = document.getElementById('text-input').value.trim();
        if (!text) {
            this.showNotification('Please enter some text first', 'error');
            return;
        }

        this.setProcessingState(true);

        try {
            let processedText = '';
            
            if (operation === 'lowercase') {
                processedText = text.toLowerCase();
            } else if (operation === 'uppercase') {
                processedText = text.toUpperCase();
            } else if (operation === 'correct') {
                const response = await fetch('https://textcorapi.onrender.com/correct', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ text: text })
                });
                
                if (response.ok) {
                    processedText = await response.text();
                } else {
                    throw new Error('API error: ' + response.status);
                }
            }

            document.getElementById('text-output').value = processedText;
            
            const operationNames = {
                'lowercase': 'converted to lowercase',
                'uppercase': 'converted to uppercase',
                'correct': 'corrected with AI'
            };
            
            this.showNotification(`Text successfully ${operationNames[operation]}`, 'success');
            
        } catch (error) {
            console.error('Error processing text:', error);
            
            let errorMessage = 'Error processing text. Please try again.';
            if (error.message.includes('timeout')) {
                errorMessage = 'The AI correction service is taking too long. Please try again.';
            } else if (error.message.includes('API error')) {
                errorMessage = 'The correction service is temporarily unavailable.';
            }
            
            this.showNotification(errorMessage, 'error');
        } finally {
            this.setProcessingState(false);
        }
    }

    setProcessingState(processing) {
        this.isProcessing = processing;
        const hasText = document.getElementById('text-input').value.trim().length > 0;
        
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.disabled = processing || !hasText;
        });
        
        if (processing) {
            document.getElementById('loading-overlay').classList.add('show');
        } else {
            document.getElementById('loading-overlay').classList.remove('show');
        }
    }

    async copyToClipboard() {
        const text = document.getElementById('text-output').value;
        if (!text) {
            this.showNotification('No text to copy', 'error');
            return;
        }

        try {
            await navigator.clipboard.writeText(text);
            this.showNotification('Text copied to clipboard', 'success');
        } catch (error) {
            console.error('Copy failed:', error);
            this.fallbackCopyToClipboard(text);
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
                this.showNotification('Text copied to clipboard', 'success');
            } else {
                throw new Error('Copy command failed');
            }
        } catch (error) {
            console.error('Fallback copy failed:', error);
            this.showNotification('Failed to copy text. Please select and copy manually.', 'error');
        } finally {
            document.body.removeChild(textArea);
        }
    }

    clearAll() {
        if (this.isProcessing) return;
        
        document.getElementById('text-input').value = '';
        document.getElementById('text-output').value = '';
        document.getElementById('char-count').textContent = '0';
        
        document.querySelectorAll('.operation-btn').forEach(btn => {
            btn.disabled = true;
        });
        
        document.getElementById('copy-btn').disabled = true;
        localStorage.removeItem('mayusc_lastText');
        
        this.showNotification('All fields cleared', 'success');
    }

    showSettingsModal() {
        document.getElementById('settings-modal').classList.add('show');
        this.closeSidebar();
    }

    hideSettingsModal() {
        document.getElementById('settings-modal').classList.remove('show');
    }

    toggleTheme(isDark) {
        const theme = isDark ? 'dark' : 'light';
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('mayusc_theme', theme);
        
        this.showNotification(`Theme changed to ${theme} mode`, 'success');
    }

    changeLanguage(lang) {
        this.currentLanguage = lang;
        localStorage.setItem('mayusc_language', lang);
        this.updateUIText();
        this.showNotification(`Language changed to ${this.getLanguageName(lang)}`, 'success');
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

    updateUIText() {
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
                characters: 'characters',
                settings: 'Settings',
                darkMode: 'Dark Mode',
                close: 'Close'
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
                characters: 'caracteres',
                settings: 'Configuración',
                darkMode: 'Modo Oscuro',
                close: 'Cerrar'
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
                characters: 'caractères',
                settings: 'Paramètres',
                darkMode: 'Mode Sombre',
                close: 'Fermer'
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
                characters: 'Zeichen',
                settings: 'Einstellungen',
                darkMode: 'Dunkler Modus',
                close: 'Schließen'
            }
        };

        const t = translations[this.currentLanguage] || translations.en;
        
        // Actualizar interfaz principal
        document.querySelector('.input-section .section-label').textContent = t.inputLabel;
        document.getElementById('text-input').placeholder = t.inputPlaceholder;
        document.querySelector('.output-section .section-label').textContent = t.outputLabel;
        document.getElementById('text-output').placeholder = t.outputPlaceholder;
        
        document.querySelector('[data-operation="lowercase"]').textContent = t.lowercase;
        document.querySelector('[data-operation="uppercase"]').textContent = t.uppercase;
        document.querySelector('[data-operation="correct"]').textContent = t.aiCorrect;
        
        document.getElementById('copy-btn').textContent = t.copy;
        document.getElementById('clear-btn').textContent = t.clear;
        document.querySelector('#loading-overlay p').textContent = t.processing;
        
        const count = document.getElementById('char-count').textContent;
        document.querySelector('.char-count').innerHTML = `<span id="char-count">${count}</span> ${t.characters}`;
        
        // Actualizar modal de settings
        document.querySelector('#settings-modal h3').textContent = t.settings;
        document.querySelector('#settings-modal label[for="language-select"]').textContent = 'Language:';
        document.querySelector('.toggle-label').textContent = t.darkMode;
        document.getElementById('close-settings').textContent = t.close;
    }

    handleKeyboardShortcuts(event) {
        // Ctrl/Cmd + Enter para corrección con IA
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            const correctBtn = document.querySelector('[data-operation="correct"]');
            if (!correctBtn.disabled) {
                this.handleOperation('correct');
            }
        }
        
        // Escape para cerrar sidebar y modal
        if (event.key === 'Escape') {
            this.closeSidebar();
            this.hideSettingsModal();
        }
        
        // Ctrl/Cmd + K para limpiar todo
        if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
            event.preventDefault();
            this.clearAll();
        }
    }

    showNotification(message, type) {
        // Remover notificaciones existentes
        document.querySelectorAll('.notification').forEach(notification => {
            notification.remove();
        });

        // Crear notificación
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Mostrar con animación
        setTimeout(() => notification.classList.add('show'), 10);
        
        // Remover después de 4 segundos
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }

    setupServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(registration => {
                    console.log('Service Worker registered successfully');
                })
                .catch(error => {
                    console.log('Service Worker registration failed:', error);
                });
        }
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    new MayuscApp();
});