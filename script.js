/**
 * FinGuard — Основной JavaScript файл
 * Модульная архитектура для SPA приложения
 * 
 * Структура:
 * 1. Утилиты и константы
 * 2. Управление вкладками (Tabs)
 * 3. Парсер данных (.txt файлов)
 * 4. Мини-уроки (Lessons)
 * 5. Викторины (Quiz)
 * 6. Проверка угроз (Threat Check)
 * 7. Intersection Observer для анимаций
 * 8. Инициализация приложения
 */

// ============================================
// 1. УТИЛИТЫ И КОНСТАНТЫ
// ============================================

const Utils = {
    /**
     * Генерация уникального ID
     */
    generateId() {
        return Math.random().toString(36).substr(2, 9);
    },

    /**
     * Безопасная вставка HTML с экранированием
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    /**
     * Задержка выполнения (для анимаций)
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    },

    /**
     * Сохранение в localStorage с обработкой ошибок
     */
    saveToStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {
            console.warn('LocalStorage не доступен:', e);
        }
    },

    /**
     * Чтение из localStorage
     */
    loadFromStorage(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (e) {
            console.warn('Ошибка чтения localStorage:', e);
            return defaultValue;
        }
    }
};

// Константы приложения
const APP_CONFIG = {
    LESSONS_FILE: 'urok.txt',
    QUIZ_FILES: ['quiz1.txt', 'quiz2.txt', 'quiz3.txt'],
    API_ENDPOINT: '/api/analyze',
    ANIMATION_DURATION: 400,
    STAGGER_DELAY: 100
};

// Категории уроков с иконками
const LESSON_CATEGORIES = {
    'Бюджетирование': '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1.41 16.09V6.91h1.09l3.96 11.18h-1.46l-.78-2.32H11.8l-.79 2.32H9.59l3.82-11.18h.01z"/>',
    'Защита данных': '<path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>',
    'ИИ-угрозы': '<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"/><path d="M12 6a1 1 0 0 0-1 1v4a1 1 0 0 0 2 0V7a1 1 0 0 0-1-1zm0 6a1 1 0 0 0-1 1v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-1-1z"/>',
    'Инвестиции': '<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>'
};

// Маркеры угроз для анализа текста
const THREAT_MARKERS = {
    urgency: [
        /срочно/gi,
        /немедленно/gi,
        /быстро/gi,
        /сейчас/gi,
        /без задержек/gi,
        /в течение часа/gi,
        /последний шанс/gi
    ],
    emotionalPressure: [
        /ваша карта заблокирована/gi,
        /счет арестован/gi,
        /возбуждено дело/gi,
        /штраф/gi,
        /блокировка/gi,
        /угроза/gi,
        /проблема/gi
    ],
    moneyRequests: [
        /переведи деньги/gi,
        /перевод средств/gi,
        /безопасный счёт/gi,
        /резервный счет/gi,
        /комиссия/gi,
        /налог/gi,
        /пошлина/gi
    ],
    personalData: [
        /cvv/gi,
        /cvc/gi,
        /код из sms/gi,
        /секретный код/gi,
        /пароль от карты/gi,
        /пин-код/gi,
        /данные карты/gi
    ],
    authorityImpersonation: [
        /полиция/gi,
        /прокуратура/gi,
        /банк/gi,
        /служба безопасности/gi,
        /следователь/gi,
        /сотрудник банка/gi
    ]
};

// ============================================
// 2. УПРАВЛЕНИЕ ВКЛАДКАМИ (TABS API)
// ============================================

const TabsManager = {
    init() {
        this.tabButtons = document.querySelectorAll('.nav-btn[data-tab]');
        this.tabPanels = document.querySelectorAll('.tab-panel');
        
        this.tabButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e));
        });

        // Поддержка клавиатуры для доступности
        this.tabButtons.forEach(btn => {
            btn.addEventListener('keydown', (e) => this.handleKeydown(e));
        });
    },

    switchTab(e) {
        const targetTab = e.target.closest('.nav-btn').dataset.tab;
        
        if (!targetTab) return;

        // Обновляем кнопки навигации
        this.tabButtons.forEach(btn => {
            const isActive = btn.dataset.tab === targetTab;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive);
            btn.setAttribute('tabindex', isActive ? '0' : '-1');
        });

        // Обновляем панели
        this.tabPanels.forEach(panel => {
            const isActive = panel.id === `panel-${targetTab}`;
            panel.classList.toggle('active', isActive);
            
            // Trigger animations for visible elements
            if (isActive) {
                setTimeout(() => {
                    this.triggerPanelAnimations(panel);
                }, 100);
            }
        });

        // Сохраняем активную вкладку
        Utils.saveToStorage('finguard_active_tab', targetTab);
    },

    handleKeydown(e) {
        const currentIndex = Array.from(this.tabButtons).indexOf(e.target);
        let newIndex;

        switch (e.key) {
            case 'ArrowRight':
            case 'ArrowDown':
                e.preventDefault();
                newIndex = (currentIndex + 1) % this.tabButtons.length;
                this.tabButtons[newIndex].focus();
                break;
            case 'ArrowLeft':
            case 'ArrowUp':
                e.preventDefault();
                newIndex = (currentIndex - 1 + this.tabButtons.length) % this.tabButtons.length;
                this.tabButtons[newIndex].focus();
                break;
            case 'Home':
                e.preventDefault();
                this.tabButtons[0].focus();
                break;
            case 'End':
                e.preventDefault();
                this.tabButtons[this.tabButtons.length - 1].focus();
                break;
        }
    },

    triggerPanelAnimations(panel) {
        const animatedElements = panel.querySelectorAll('.fade-in, .lesson-card, .quiz-item, .pricing-card');
        animatedElements.forEach((el, index) => {
            setTimeout(() => {
                el.classList.add('visible');
            }, index * APP_CONFIG.STAGGER_DELAY);
        });
    },

    restoreActiveTab() {
        const savedTab = Utils.loadFromStorage('finguard_active_tab', 'lessons');
        const tabBtn = document.querySelector(`.nav-btn[data-tab="${savedTab}"]`);
        if (tabBtn) {
            tabBtn.click();
        }
    }
};

// ============================================
// 3. ПАРСЕР ДАННЫХ (.TXT ФАЙЛОВ)
// ============================================

const DataParser = {
    /**
     * Загрузка и парсинг JSON файла
     */
    async loadJSONFile(filePath) {
        try {
            const response = await fetch(filePath);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            return data;
        } catch (error) {
            console.error(`Ошибка загрузки файла ${filePath}:`, error);
            return this.getFallbackData(filePath);
        }
    },

    /**
     * Fallback данные при ошибке загрузки
     */
    getFallbackData(filePath) {
        console.warn(`Используем fallback данные для ${filePath}`);
        
        if (filePath.includes('urok')) {
            return this.getFallbackLessons();
        } else if (filePath.includes('quiz')) {
            return this.getFallbackQuiz();
        }
        
        return [];
    },

    /**
     * Fallback уроки
     */
    getFallbackLessons() {
        return [
            {
                category: 'Бюджетирование',
                title: 'Основы личного бюджета',
                content: 'Правильное управление личными финансами начинается с планирования бюджета. Важно отслеживать все доходы и расходы, разделять их на обязательные и необязательные. Рекомендуется использовать правило 50/30/20: 50% дохода на обязательные расходы, 30% на желания и 20% на сбережения.',
                excerpt: 'Научитесь правильно планировать свой бюджет и контролировать расходы'
            },
            {
                category: 'Защита данных',
                title: 'Как защитить свои персональные данные',
                content: 'В цифровую эпоху защита персональных данных критически важна. Никогда не передавайте CVV-код карты, пароли из SMS, пин-коды. Используйте сложные пароли, двухфакторную аутентификацию. Проверяйте URL сайтов перед вводом данных карт.',
                excerpt: 'Узнайте основные правила защиты конфиденциальной информации'
            },
            {
                category: 'ИИ-угрозы',
                title: 'Распознавание ИИ-мошенничества',
                content: 'Мошенники всё чаще используют ИИ для создания убедительных фишинговых сообщений. Обращайте внимание на срочность, эмоциональное давление, запросы конфиденциальных данных. Проверяйте информацию через официальные каналы связи.',
                excerpt: 'Научитесь распознавать мошеннические схемы с использованием ИИ'
            },
            {
                category: 'Инвестиции',
                title: 'Основы инвестирования для начинающих',
                content: 'Инвестирование позволяет приумножить капитал. Начните с изучения базовых инструментов: депозиты, облигации, акции. Диверсифицируйте портфель, не вкладывайте всё в один актив. Помните о соотношении риска и доходности.',
                excerpt: 'Первые шаги в мире инвестиций: с чего начать новичку'
            }
        ];
    },

    /**
     * Fallback викторина
     */
    getFallbackQuiz() {
        return [
            {
                question: 'Что такое CVV-код банковской карты?',
                options: [
                    'Номер карты',
                    'Трёхзначный код безопасности на обратной стороне карты',
                    'Пин-код для банкомата',
                    'Дата окончания действия карты'
                ],
                correct: 1,
                explanation: 'CVV-код (Card Verification Value) — это трёхзначный код на обратной стороне карты, используемый для подтверждения онлайн-платежей. Никогда не передавайте его никому!'
            },
            {
                question: 'Какой процент дохода рекомендуется откладывать на сбережения по правилу 50/30/20?',
                options: [
                    '10%',
                    '20%',
                    '30%',
                    '50%'
                ],
                correct: 1,
                explanation: 'Правило 50/30/20 рекомендует откладывать 20% дохода на сбережения и инвестиции, 50% на обязательные расходы и 30% на личные желания.'
            },
            {
                question: 'Что делать, если вам позвонили из «банка» и просят сообщить код из SMS?',
                options: [
                    'Сообщить код, так как это сотрудник банка',
                    'Положить трубку и перезвонить в банк по официальному номеру',
                    'Сообщить только последние 4 цифры карты',
                    'Перезвонить на номер, с которого позвонили'
                ],
                correct: 1,
                explanation: 'Настоящие сотрудники банка никогда не запрашивают коды из SMS. Положите трубку и перезвоните в банк по официальному номеру с сайта или карты.'
            },
            {
                question: 'Какой признак наиболее вероятно указывает на мошенническое сообщение?',
                options: [
                    'Грамотный текст без ошибок',
                    'Требование срочных действий и перевода денег',
                    'Указание официального названия компании',
                    'Наличие логотипа организации'
                ],
                correct: 1,
                explanation: 'Требование срочных действий, переводов на «безопасные счета» — классический признак мошенничества. Мошенники создают искусственную срочность, чтобы жертва не успела подумать.'
            },
            {
                question: 'Что такое диверсификация инвестиционного портфеля?',
                options: [
                    'Вложение всех средств в один актив',
                    'Распределение инвестиций между разными активами',
                    'Ежедневная покупка и продажа акций',
                    'Хранение денег только наличными'
                ],
                correct: 1,
                explanation: 'Диверсификация — это распределение инвестиций между различными активами для снижения рисков. «Не кладите все яйца в одну корзину».'
            }
        ];
    },

    /**
     * Альтернативный парсер для текстового формата с разделителями
     * Формат: заголовок|||категория|||содержание
     */
    parseTextFormat(text, delimiter = '|||') {
        const lines = text.split('\n').filter(line => line.trim());
        const items = [];
        
        for (let i = 0; i < lines.length; i += 3) {
            if (lines[i] && lines[i + 1] && lines[i + 2]) {
                items.push({
                    title: lines[i].trim(),
                    category: lines[i + 1].trim(),
                    content: lines[i + 2].trim()
                });
            }
        }
        
        return items;
    }
};

// ============================================
// 4. МИНИ-УРОКИ (LESSONS MODULE)
// ============================================

const LessonsModule = {
    lessons: [],
    container: null,
    modal: null,

    async init() {
        this.container = document.getElementById('lessons-container');
        this.modal = document.getElementById('lesson-modal');
        
        await this.loadLessons();
        this.setupFilters();
        this.setupModal();
    },

    async loadLessons() {
        this.lessons = await DataParser.loadJSONFile(APP_CONFIG.LESSONS_FILE);
        this.renderLessons(this.lessons);
    },

    renderLessons(lessons) {
        if (!this.container) return;

        this.container.innerHTML = '';

        lessons.forEach((lesson, index) => {
            const card = this.createLessonCard(lesson, index);
            this.container.appendChild(card);
            
            // Intersection Observer для анимации появления
            setTimeout(() => {
                card.classList.add('visible');
            }, index * APP_CONFIG.STAGGER_DELAY);
        });
    },

    createLessonCard(lesson, index) {
        const card = document.createElement('article');
        card.className = 'lesson-card';
        card.style.transitionDelay = `${index * APP_CONFIG.STAGGER_DELAY}ms`;
        card.setAttribute('data-category', lesson.category);
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        card.setAttribute('aria-label', `Открыть урок: ${lesson.title}`);

        const iconSvg = LESSON_CATEGORIES[lesson.category] || LESSON_CATEGORIES['Бюджетирование'];

        card.innerHTML = `
            <div class="lesson-card-icon">
                <svg viewBox="0 0 24 24" aria-hidden="true">${iconSvg}</svg>
            </div>
            <h3 class="lesson-card-title">${Utils.escapeHtml(lesson.title)}</h3>
            <p class="lesson-card-excerpt">${Utils.escapeHtml(lesson.excerpt || lesson.content.substring(0, 100) + '...')}</p>
            <span class="lesson-card-category">${Utils.escapeHtml(lesson.category)}</span>
        `;

        // Обработчики событий
        card.addEventListener('click', () => this.openModal(lesson));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.openModal(lesson);
            }
        });

        return card;
    },

    setupFilters() {
        const filterBtns = document.querySelectorAll('.filter-btn[data-category]');
        
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const category = btn.dataset.category;
                
                // Обновляем активный класс
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                // Фильтруем уроки
                const filtered = category === 'all' 
                    ? this.lessons 
                    : this.lessons.filter(l => l.category === category);
                
                this.renderLessons(filtered);
            });
        });
    },

    setupModal() {
        if (!this.modal) return;

        const closeBtn = this.modal.querySelector('.modal-close');
        
        closeBtn.addEventListener('click', () => this.closeModal());
        
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });

        // Закрытие по ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.modal.classList.contains('active')) {
                this.closeModal();
            }
        });
    },

    openModal(lesson) {
        if (!this.modal) return;

        const titleEl = this.modal.querySelector('#modal-title');
        const categoryEl = this.modal.querySelector('.modal-category');
        const bodyEl = this.modal.querySelector('.modal-body');

        titleEl.textContent = lesson.title;
        categoryEl.textContent = lesson.category;
        bodyEl.innerHTML = `<p>${Utils.escapeHtml(lesson.content).replace(/\n/g, '</p><p>')}</p>`;

        this.modal.classList.remove('hidden');
        this.modal.classList.add('active');
        
        // Фокус на модальное окно для доступности
        closeBtn = this.modal.querySelector('.modal-close');
        closeBtn.focus();
        
        // Блокируем скролл фона
        document.body.style.overflow = 'hidden';
    },

    closeModal() {
        if (!this.modal) return;

        this.modal.classList.remove('active');
        this.modal.classList.add('hidden');
        
        // Возвращаем скролл
        document.body.style.overflow = '';
    }
};

// ============================================
// 5. ВИКТОРИНЫ (QUIZ MODULE)
// ============================================

const QuizModule = {
    quizzes: [],
    currentQuiz: null,
    currentQuestionIndex: 0,
    score: 0,
    userAnswers: [],

    async init() {
        this.quizListContainer = document.getElementById('quiz-list');
        this.quizSelectionEl = document.getElementById('quiz-selection');
        this.quizActiveEl = document.getElementById('quiz-active');
        this.quizResultEl = document.getElementById('quiz-result');
        
        await this.loadQuizzes();
        this.setupEventListeners();
    },

    async loadQuizzes() {
        // Загружаем несколько файлов викторин
        const quizPromises = APP_CONFIG.QUIZ_FILES.map(file => 
            DataParser.loadJSONFile(file).then(data => ({
                id: file.replace('.txt', ''),
                title: this.getQuizTitle(file),
                difficulty: this.getQuizDifficulty(file),
                questions: data
            }))
        );

        this.quizzes = await Promise.all(quizPromises);
        this.renderQuizList();
    },

    getQuizTitle(filename) {
        const titles = {
            'quiz1': 'Основы финансовой грамотности',
            'quiz2': 'Защита от мошенничества',
            'quiz3': 'Инвестиции для начинающих'
        };
        const key = filename.replace('.txt', '');
        return titles[key] || 'Викторина';
    },

    getQuizDifficulty(filename) {
        if (filename.includes('quiz1')) return 'basic';
        if (filename.includes('quiz2')) return 'intermediate';
        return 'advanced';
    },

    getDifficultyLabel(difficulty) {
        const labels = {
            'basic': 'Базовый',
            'intermediate': 'Средний',
            'advanced': 'Продвинутый'
        };
        return labels[difficulty] || difficulty;
    },

    renderQuizList() {
        if (!this.quizListContainer) return;

        this.quizListContainer.innerHTML = '';

        this.quizzes.forEach((quiz, index) => {
            const quizItem = document.createElement('div');
            quizItem.className = 'quiz-item';
            quizItem.style.transitionDelay = `${index * APP_CONFIG.STAGGER_DELAY}ms`;
            quizItem.setAttribute('tabindex', '0');
            quizItem.setAttribute('role', 'button');
            quizItem.setAttribute('aria-label', `Начать викторину: ${quiz.title}`);

            quizItem.innerHTML = `
                <div class="quiz-item-header">
                    <h3 class="quiz-item-title">${Utils.escapeHtml(quiz.title)}</h3>
                    <span class="quiz-item-difficulty difficulty-${quiz.difficulty}">
                        ${this.getDifficultyLabel(quiz.difficulty)}
                    </span>
                </div>
                <div class="quiz-item-meta">
                    <span>${quiz.questions.length} вопросов</span>
                    <span>•</span>
                    <span>~${Math.ceil(quiz.questions.length * 1.5)} мин</span>
                </div>
            `;

            quizItem.addEventListener('click', () => this.startQuiz(quiz));
            quizItem.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.startQuiz(quiz);
                }
            });

            setTimeout(() => {
                quizItem.classList.add('visible');
            }, index * APP_CONFIG.STAGGER_DELAY);

            this.quizListContainer.appendChild(quizItem);
        });
    },

    setupEventListeners() {
        // Кнопка назад
        const backBtn = document.querySelector('.quiz-back-btn');
        if (backBtn) {
            backBtn.addEventListener('click', () => this.showQuizList());
        }

        // Кнопка перезапуска
        const restartBtn = document.querySelector('.quiz-restart-btn');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => this.restartQuiz());
        }

        // Кнопка домой
        const homeBtn = document.querySelector('.quiz-home-btn');
        if (homeBtn) {
            homeBtn.addEventListener('click', () => this.showQuizList());
        }
    },

    startQuiz(quiz) {
        this.currentQuiz = quiz;
        this.currentQuestionIndex = 0;
        this.score = 0;
        this.userAnswers = [];

        this.quizSelectionEl.classList.add('hidden');
        this.quizActiveEl.classList.remove('hidden');
        this.quizResultEl.classList.add('hidden');

        this.renderQuestion();
    },

    renderQuestion() {
        if (!this.currentQuiz) return;

        const question = this.currentQuiz.questions[this.currentQuestionIndex];
        const totalQuestions = this.currentQuiz.questions.length;

        // Обновляем прогресс
        const progressFill = document.querySelector('.quiz-progress-fill');
        const progressText = document.querySelector('.quiz-progress-text');
        
        if (progressFill) {
            progressFill.style.width = `${((this.currentQuestionIndex + 1) / totalQuestions) * 100}%`;
        }
        if (progressText) {
            progressText.textContent = `Вопрос ${this.currentQuestionIndex + 1} из ${totalQuestions}`;
        }

        // Рендерим вопрос
        const questionText = document.querySelector('.quiz-question-text');
        const optionsContainer = document.querySelector('.quiz-options');
        const feedbackEl = document.querySelector('.quiz-feedback');

        if (questionText) {
            questionText.textContent = question.question;
        }

        if (optionsContainer) {
            optionsContainer.innerHTML = '';
            
            question.options.forEach((option, index) => {
                const optionBtn = document.createElement('button');
                optionBtn.className = 'quiz-option';
                optionBtn.textContent = option;
                optionBtn.setAttribute('data-index', index);
                optionBtn.setAttribute('role', 'radio');
                optionBtn.setAttribute('aria-label', option);
                
                optionBtn.addEventListener('click', () => this.selectAnswer(index));
                
                optionsContainer.appendChild(optionBtn);
            });
        }

        // Скрываем фидбек
        if (feedbackEl) {
            feedbackEl.classList.add('hidden');
        }
    },

    selectAnswer(selectedIndex) {
        if (!this.currentQuiz) return;

        const question = this.currentQuiz.questions[this.currentQuestionIndex];
        const options = document.querySelectorAll('.quiz-option');
        const feedbackEl = document.querySelector('.quiz-feedback');
        const feedbackIcon = document.querySelector('.feedback-icon');
        const feedbackTitle = document.querySelector('.feedback-title');
        const feedbackExplanation = document.querySelector('.feedback-explanation');
        const nextBtn = document.querySelector('.quiz-next-btn');

        // Блокируем повторные клики
        options.forEach(opt => opt.style.pointerEvents = 'none');

        // Проверяем ответ
        const isCorrect = selectedIndex === question.correct;
        
        if (isCorrect) {
            this.score++;
            options[selectedIndex].classList.add('correct');
            if (feedbackIcon) feedbackIcon.textContent = '✅';
            if (feedbackTitle) feedbackTitle.textContent = 'Правильно!';
            if (feedbackTitle) feedbackTitle.style.color = 'var(--success)';
        } else {
            options[selectedIndex].classList.add('incorrect');
            options[question.correct].classList.add('correct');
            if (feedbackIcon) feedbackIcon.textContent = '❌';
            if (feedbackTitle) feedbackTitle.textContent = 'Неправильно';
            if (feedbackTitle) feedbackTitle.style.color = 'var(--danger)';
        }

        this.userAnswers.push({
            questionIndex: this.currentQuestionIndex,
            selected: selectedIndex,
            correct: question.correct,
            isCorrect
        });

        // Показываем объяснение
        if (feedbackExplanation) {
            feedbackExplanation.textContent = question.explanation;
        }

        if (feedbackEl) {
            feedbackEl.classList.remove('hidden');
        }

        // Настраиваем кнопку "Далее"
        if (nextBtn) {
            const isLastQuestion = this.currentQuestionIndex === this.currentQuiz.questions.length - 1;
            nextBtn.textContent = isLastQuestion ? 'Завершить тест' →' : 'Следующий вопрос →';
            
            nextBtn.onclick = () => {
                if (isLastQuestion) {
                    this.finishQuiz();
                } else {
                    this.currentQuestionIndex++;
                    this.renderQuestion();
                }
            };
        }
    },

    finishQuiz() {
        const totalQuestions = this.currentQuiz.questions.length;
        const percentage = Math.round((this.score / totalQuestions) * 100);

        this.quizActiveEl.classList.add('hidden');
        this.quizResultEl.classList.remove('hidden');

        const scoreValue = document.querySelector('.score-value');
        const scoreTotal = document.querySelector('.score-total');
        const resultPercentage = document.querySelector('.result-percentage');
        const resultMessage = document.querySelector('.result-message');

        if (scoreValue) scoreValue.textContent = this.score;
        if (scoreTotal) scoreTotal.textContent = `из ${totalQuestions}`;
        if (resultPercentage) resultPercentage.textContent = `${percentage}% правильных ответов`;

        // Сообщение в зависимости от результата
        if (resultMessage) {
            if (percentage === 100) {
                resultMessage.textContent = 'Великолепно! Вы отлично разбираетесь в теме!';
                this.startConfetti();
            } else if (percentage >= 80) {
                resultMessage.textContent = 'Отличный результат! Так держать!';
            } else if (percentage >= 60) {
                resultMessage.textContent = 'Хорошо, но есть куда расти. Повторите материал и попробуйте снова!';
            } else {
                resultMessage.textContent = 'Рекомендуем изучить обучающие материалы и пройти тест повторно.';
            }
        }
    },

    restartQuiz() {
        if (this.currentQuiz) {
            this.startQuiz(this.currentQuiz);
        }
    },

    showQuizList() {
        this.quizSelectionEl.classList.remove('hidden');
        this.quizActiveEl.classList.add('hidden');
        this.quizResultEl.classList.add('hidden');
        this.currentQuiz = null;
    },

    // Конфетти эффект
    startConfetti() {
        const canvas = document.getElementById('confetti-canvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const particles = [];
        const colors = ['#4fd1c5', '#f6e05e', '#48bb78', '#4299e1', '#f56565'];

        for (let i = 0; i < 200; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height - canvas.height,
                size: Math.random() * 10 + 5,
                color: colors[Math.floor(Math.random() * colors.length)],
                speedY: Math.random() * 3 + 2,
                speedX: Math.random() * 2 - 1,
                rotation: Math.random() * 360,
                rotationSpeed: Math.random() * 10 - 5
            });
        }

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            particles.forEach(p => {
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate((p.rotation * Math.PI) / 180);
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                ctx.restore();

                p.y += p.speedY;
                p.x += p.speedX;
                p.rotation += p.rotationSpeed;

                if (p.y > canvas.height) {
                    p.y = -p.size;
                    p.x = Math.random() * canvas.width;
                }
            });

            requestAnimationFrame(animate);
        }

        animate();

        // Останавливаем через 5 секунд
        setTimeout(() => {
            canvas.classList.add('hidden');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }, 5000);

        canvas.classList.remove('hidden');
    }
};

// ============================================
// 6. ПРОВЕРКА УГРОЗ (THREAT CHECK MODULE)
// ============================================

const ThreatCheckModule = {
    analyzeBtn: null,
    clearBtn: null,
    textarea: null,
    loadingEl: null,
    resultEl: null,

    init() {
        this.analyzeBtn = document.getElementById('analyze-btn');
        this.clearBtn = document.getElementById('clear-btn');
        this.textarea = document.getElementById('threat-text');
        this.loadingEl = document.getElementById('threat-loading');
        this.resultEl = document.getElementById('threat-result');

        this.setupEventListeners();
    },

    setupEventListeners() {
        if (this.analyzeBtn) {
            this.analyzeBtn.addEventListener('click', () => this.analyzeText());
        }

        if (this.clearBtn) {
            this.clearBtn.addEventListener('click', () => this.clearForm());
        }

        // Авто-resize textarea
        if (this.textarea) {
            this.textarea.addEventListener('input', () => {
                this.textarea.style.height = 'auto';
                this.textarea.style.height = this.textarea.scrollHeight + 'px';
            });
        }
    },

    async analyzeText() {
        const text = this.textarea?.value.trim();

        if (!text) {
            alert('Пожалуйста, введите текст для анализа');
            return;
        }

        // Показываем индикатор загрузки
        this.showLoading(true);

        // Имитация задержки анализа (для UX)
        await Utils.delay(1500);

        // Выполняем анализ
        const analysis = this.performAnalysis(text);
        
        // Для production: здесь можно отправить текст на LLM API
        // const llmAnalysis = await this.callLLMAPI(text);

        this.showLoading(false);
        this.displayResults(analysis);
    },

    performAnalysis(text) {
        const flaggedPhrases = [];
        const markers = [];
        let riskScore = 0;

        // Проверяем каждую категорию маркеров
        for (const [category, patterns] of Object.entries(THREAT_MARKERS)) {
            patterns.forEach(pattern => {
                const matches = text.match(pattern);
                if (matches) {
                    matches.forEach(match => {
                        flaggedPhrases.push(match);
                        if (!markers.includes(category)) {
                            markers.push(category);
                        }
                    });
                    
                    // Увеличиваем риск
                    riskScore += matches.length * 10;
                }
            });
        }

        // Определяем уровень риска
        let riskLevel = 'low';
        let riskPercentage = Math.min(riskScore, 100);

        if (riskScore >= 50) {
            riskLevel = 'high';
        } else if (riskScore >= 20) {
            riskLevel = 'medium';
        }

        // Генерируем рекомендации
        const recommendations = this.generateRecommendations(markers, riskLevel);

        return {
            riskLevel,
            riskPercentage,
            flaggedPhrases: [...new Set(flaggedPhrases)], // Убираем дубликаты
            markers,
            recommendations
        };
    },

    generateRecommendations(markers, riskLevel) {
        const recommendations = [];

        if (markers.includes('urgency')) {
            recommendations.push('⚠️ Сообщение создаёт искусственную срочность. Не торопитесь с решениями.');
        }

        if (markers.includes('emotionalPressure')) {
            recommendations.push('😰 Обнаружено эмоциональное давление. Мошенники часто запугивают жертв.');
        }

        if (markers.includes('moneyRequests')) {
            recommendations.push('💰 Запрос перевода денег — красный флаг. Никогда не переводите деньги незнакомцам.');
        }

        if (markers.includes('personalData')) {
            recommendations.push('🔒 Запрос конфиденциальных данных. Банки никогда не спрашивают CVV и коды из SMS.');
        }

        if (markers.includes('authorityImpersonation')) {
            recommendations.push('👮 Попытка выдать себя за представителя власти/банка. Перезвоните в организацию по официальному номеру.');
        }

        if (riskLevel === 'high') {
            recommendations.push('🚨 ВЫСОКИЙ РИСК! Скорее всего, это попытка мошенничества. Прекратите общение и заблокируйте контакт.');
        } else if (riskLevel === 'medium') {
            recommendations.push('⚡ Будьте осторожны. Проявите скептицизм и проверьте информацию через официальные каналы.');
        } else {
            recommendations.push('✅ Низкий риск, но сохраняйте бдительность. Всегда проверяйте подозрительные сообщения.');
        }

        return recommendations;
    },

    /**
     * Пример интеграции с LLM API
     * Раскомментируйте и настройте для production
     */
    async callLLMAPI(text) {
        try {
            const response = await fetch(APP_CONFIG.API_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // 'Authorization': `Bearer ${YOUR_API_KEY}`
                },
                body: JSON.stringify({
                    text: text,
                    // Для OpenAI:
                    // model: 'gpt-4',
                    // messages: [{
                    //     role: 'system',
                    //     content: 'Ты эксперт по финансовой безопасности. Проанализируй текст на признаки мошенничества.'
                    // }, {
                    //     role: 'user',
                    //     content: text
                    // }]
                })
            });

            const data = await response.json();
            return data.analysis;
        } catch (error) {
            console.error('Ошибка LLM API:', error);
            return null;
        }
    },

    showLoading(show) {
        if (this.loadingEl) {
            this.loadingEl.classList.toggle('hidden', !show);
        }
        if (this.resultEl) {
            if (show) {
                this.resultEl.classList.add('hidden');
            }
        }
        if (this.analyzeBtn) {
            this.analyzeBtn.disabled = show;
        }
        if (this.textarea) {
            this.textarea.disabled = show;
        }
    },

    displayResults(analysis) {
        if (!this.resultEl) return;

        const riskBadge = document.getElementById('risk-badge');
        const riskLevelSpan = this.resultEl.querySelector('.risk-level');
        const riskMeterFill = document.getElementById('risk-meter-fill');
        const flaggedPhrasesEl = document.getElementById('flagged-phrases');
        const markersListEl = document.getElementById('markers-list');
        const recommendationsEl = document.getElementById('recommendations');

        // Уровень риска
        if (riskBadge) {
            riskBadge.className = `risk-badge ${analysis.riskLevel}`;
        }
        if (riskLevelSpan) {
            const levelLabels = {
                'low': 'Низкий риск',
                'medium': 'Средний риск',
                'high': 'Высокий риск'
            };
            riskLevelSpan.textContent = levelLabels[analysis.riskLevel];
        }

        // Шкала риска
        if (riskMeterFill) {
            riskMeterFill.style.width = `${analysis.riskPercentage}%`;
        }

        // Подозрительные фразы
        if (flaggedPhrasesEl) {
            if (analysis.flaggedPhrases.length > 0) {
                flaggedPhrasesEl.innerHTML = analysis.flaggedPhrases
                    .map(phrase => `<li><strong>"${Utils.escapeHtml(phrase)}"</strong></li>`)
                    .join('');
            } else {
                flaggedPhrasesEl.innerHTML = '<li>Подозрительных фраз не найдено</li>';
            }
        }

        // Маркеры
        if (markersListEl) {
            const markerLabels = {
                'urgency': 'Срочность',
                'emotionalPressure': 'Эмоциональное давление',
                'moneyRequests': 'Запросы денег',
                'personalData': 'Запрос личных данных',
                'authorityImpersonation': 'Выдача себя за другого'
            };

            if (analysis.markers.length > 0) {
                markersListEl.innerHTML = analysis.markers
                    .map(marker => `<span class="marker-tag">${markerLabels[marker] || marker}</span>`)
                    .join('');
            } else {
                markersListEl.innerHTML = '<span class="marker-tag">Маркеров не найдено</span>';
            }
        }

        // Рекомендации
        if (recommendationsEl) {
            recommendationsEl.innerHTML = analysis.recommendations
                .map(rec => `<li>${rec}</li>`)
                .join('');
        }

        // Показываем результат
        this.resultEl.classList.remove('hidden');
        
        // Скролл к результату
        this.resultEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },

    clearForm() {
        if (this.textarea) {
            this.textarea.value = '';
            this.textarea.style.height = 'auto';
        }
        if (this.resultEl) {
            this.resultEl.classList.add('hidden');
        }
        if (this.textarea) {
            this.textarea.focus();
        }
    }
};

// ============================================
// 7. INTERSECTION OBSERVER ДЛЯ АНИМАЦИЙ
// ============================================

const AnimationObserver = {
    observer: null,

    init() {
        const options = {
            root: null,
            rootMargin: '0px',
            threshold: 0.1
        };

        this.observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    this.observer.unobserve(entry.target);
                }
            });
        }, options);

        // Наблюдаем за элементами
        this.observeElements();
    },

    observeElements() {
        const elements = document.querySelectorAll('.fade-in, .lesson-card, .quiz-item, .pricing-card');
        elements.forEach(el => {
            this.observer.observe(el);
        });
    },

    refresh() {
        // Перенаблюдение после динамических изменений
        this.observeElements();
    }
};

// ============================================
// 8. ТЕМНАЯ ТЕМА
// ============================================

const ThemeManager = {
    toggleBtn: null,

    init() {
        this.toggleBtn = document.querySelector('.theme-toggle');
        
        // Восстанавливаем сохранённую тему
        const savedTheme = Utils.loadFromStorage('finguard_theme', 'light');
        this.setTheme(savedTheme);

        if (this.toggleBtn) {
            this.toggleBtn.addEventListener('click', () => this.toggleTheme());
        }
    },

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        this.setTheme(newTheme);
    },

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        Utils.saveToStorage('finguard_theme', theme);
    }
};

// ============================================
// 9. МОБИЛЬНОЕ МЕНЮ
// ============================================

const MobileMenu = {
    toggleBtn: null,
    nav: null,

    init() {
        this.toggleBtn = document.querySelector('.mobile-menu-toggle');
        this.nav = document.querySelector('.nav-list');

        if (this.toggleBtn) {
            this.toggleBtn.addEventListener('click', () => this.toggleMenu());
        }
    },

    toggleMenu() {
        const isExpanded = this.toggleBtn.getAttribute('aria-expanded') === 'true';
        this.toggleBtn.setAttribute('aria-expanded', !isExpanded);
        this.nav?.classList.toggle('mobile-open', !isExpanded);
    }
};

// ============================================
// 10. ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ
// ============================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('FinGuard: Инициализация приложения...');

    // Инициализируем модули
    ThemeManager.init();
    TabsManager.init();
    MobileMenu.init();
    AnimationObserver.init();
    
    // Загружаем контент вкладок
    await LessonsModule.init();
    await QuizModule.init();
    ThreatCheckModule.init();

    // Восстанавливаем последнюю активную вкладку
    TabsManager.restoreActiveTab();

    console.log('FinGuard: Приложение готово к работе!');
});

// Service Worker регистрация (для PWA в будущем)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // navigator.serviceWorker.register('/sw.js')
        //     .then(reg => console.log('SW зарегистрирован:', reg.scope))
        //     .catch(err => console.log('SW ошибка:', err));
    });
}
