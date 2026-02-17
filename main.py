import asyncio
import logging
import sqlite3
from aiogram import Bot, Dispatcher, types, F
from aiogram.filters import Command, CommandStart
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, Message
from aiogram.utils.keyboard import InlineKeyboardBuilder

# --- КОНФИГУРАЦИЯ ---
BOT_TOKEN = "7357884393:AAEqvJowR4nYDBYcmT-mdQvTw6cFUze5nYg"
ADMIN_ID = 1208503478  # Замените на ваш числовой ID в Telegram

# --- ЛОГИРОВАНИЕ ---
logging.basicConfig(level=logging.INFO)

# --- БАЗА ДАННЫХ ---
def init_db():
    conn = sqlite3.connect('formulas.db')
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS formulas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            file_id TEXT NOT NULL,
            keywords TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()

def add_formula_db(name, file_id, keywords):
    conn = sqlite3.connect('formulas.db')
    cursor = conn.cursor()
    cursor.execute('INSERT INTO formulas (name, file_id, keywords) VALUES (?, ?, ?)', 
                   (name, file_id, keywords.lower()))
    conn.commit()
    conn.close()

def search_formula_db(query):
    conn = sqlite3.connect('formulas.db')
    cursor = conn.cursor()
    query = query.lower()
    cursor.execute('SELECT id, name, file_id FROM formulas WHERE keywords LIKE ?', (f'%{query}%',))
    results = cursor.fetchall()
    conn.close()
    return results

def get_formula_by_id(formula_id):
    conn = sqlite3.connect('formulas.db')
    cursor = conn.cursor()
    cursor.execute('SELECT name, file_id FROM formulas WHERE id = ?', (formula_id,))
    result = cursor.fetchone()
    conn.close()
    return result

# --- МАШИНА СОСТОЯНИЙ (FSM) ДЛЯ АДМИНА ---
class AdminState(StatesGroup):
    waiting_for_image = State()
    waiting_for_name = State()

# --- ИНИЦИАЛИЗАЦИЯ БОТА ---
bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()

# --- ОБРАБОТЧИКИ (HANDLERS) ---

@dp.message(CommandStart())
async def cmd_start(message: types.Message):
    await message.answer(
        "Здравствуйте! Я бот-справочник математических формул.\n"
        "Введите название темы (например, 'Тригонометрия'), чтобы найти формулы."
    )

@dp.message(Command("admin"))
async def cmd_admin(message: types.Message, state: FSMContext):
    if message.from_user.id != ADMIN_ID:
        return
    
    await message.answer("Режим администратора активирован. Пожалуйста, отправьте изображение формулы.")
    await state.set_state(AdminState.waiting_for_image)

@dp.message(AdminState.waiting_for_image, F.photo)
async def process_image(message: types.Message, state: FSMContext):
    file_id = message.photo[-1].file_id
    await state.update_data(file_id=file_id)
    await message.answer("Изображение принято. Теперь введите название и ключевые слова для поиска (через пробел).")
    await state.set_state(AdminState.waiting_for_name)

@dp.message(AdminState.waiting_for_name)
async def process_name(message: types.Message, state: FSMContext):
    data = await state.get_data()
    file_id = data.get('file_id')
    name = message.text
    keywords = message.text
    
    add_formula_db(name, file_id, keywords)
    
    await message.answer("Формула успешно добавлена в базу данных.")
    await state.clear()

# Исправлено: types.Message вместо Message
@dp.message(AdminState.waiting_for_image)
async def invalid_image(message: types.Message):
    await message.answer("Пожалуйста, отправьте именно изображение (фото).")

# Исправлено: types.Message вместо Message
@dp.message(AdminState.waiting_for_name)
async def invalid_name(message: types.Message):
    await message.answer("Пожалуйста, введите текст с названием формулы.")

# --- ПОИСК ФОРМУЛ (ОБЫЧНЫЕ СООБЩЕНИЯ) ---
@dp.message()
async def search_formulas(message: types.Message):
    # Исключаем обработку команд и состояний админа, если нужно, но здесь упрощено
    # Проверка, не находится ли пользователь в состоянии админа (опционально)
    query = message.text
    results = search_formula_db(query)
    
    if not results:
        await message.answer("По вашему запросу ничего не найдено.")
        return

    builder = InlineKeyboardBuilder()
    for formula_id, name, _ in results:
        builder.button(text=name, callback_data=f"formula_{formula_id}")
    builder.adjust(1) # Кнопки в один столбец
    
    await message.answer(
        f"Найдено формул: {len(results)}. Выберите нужную:",
        reply_markup=builder.as_markup()
    )

# --- ОБРАБОТКА НАЖАТИЯ НА КНОПКУ ---
@dp.callback_query(F.data.startswith("formula_"))
async def send_formula(callback: types.CallbackQuery):
    formula_id = int(callback.data.split("_")[1])
    result = get_formula_by_id(formula_id)
    
    if result:
        name, file_id = result
        await callback.message.answer_photo(photo=file_id, caption=f"Формула: {name}")
    else:
        await callback.answer("Ошибка: формула не найдена", show_alert=True)
    
    await callback.answer()

# --- ЗАПУСК ---
async def main():
    init_db()
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())