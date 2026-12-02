from flask import Flask, jsonify

flask_app = Flask(__name__)

CHILDHOOD_GAMES = [
    {"slug": "tic-tac-toe", "title": "Tic-Tac-Toe", "icon": "❌⭕", "color": "card-coral", "category": "Strategy", "players": "1P vs AI", "difficulty": "Easy", "max_bonus": 120},
    {"slug": "snake", "title": "Snake Classic", "icon": "🐍🍎", "color": "card-mint", "category": "Arcade", "players": "1P", "difficulty": "Medium", "max_bonus": 150},
    {"slug": "rock-paper-scissors", "title": "Rock Paper Scissors", "icon": "✊✋✌️", "color": "card-sun", "category": "Reflex", "players": "1P vs AI", "difficulty": "Easy", "max_bonus": 110},
    {"slug": "memory-flip", "title": "Memory Card Flip", "icon": "🃏✨", "color": "card-sky", "category": "Memory", "players": "1P", "difficulty": "Medium", "max_bonus": 140},
    {"slug": "minesweeper", "title": "Minesweeper", "icon": "💣🚩", "color": "card-grape", "category": "Logic", "players": "1P", "difficulty": "Hard", "max_bonus": 180},
    {"slug": "connect-four", "title": "Connect Four", "icon": "🔴🟡", "color": "card-ocean", "category": "Strategy", "players": "1P vs AI", "difficulty": "Medium", "max_bonus": 150},
    {"slug": "simon-says", "title": "Simon Says", "icon": "🎨🔔", "color": "card-berry", "category": "Pattern", "players": "1P", "difficulty": "Medium", "max_bonus": 160},
    {"slug": "whack-a-mole", "title": "Whack-a-Mole", "icon": "🐹🔨", "color": "card-tangerine", "category": "Speed", "players": "1P", "difficulty": "Easy", "max_bonus": 130},
    {"slug": "hangman", "title": "Word Hangman", "icon": "🔤🎈", "color": "card-teal", "category": "Vocabulary", "players": "1P", "difficulty": "Medium", "max_bonus": 140},
    {"slug": "game-2048", "title": "2048 Tile Merge", "icon": "🔢🚀", "color": "card-indigo", "category": "Puzzle", "players": "1P", "difficulty": "Hard", "max_bonus": 200},
]


@flask_app.route("/")
def flask_arcade_catalog():
    return jsonify({
        "service": "Childhood Games Catalog",
        "total_games": len(CHILDHOOD_GAMES),
        "games": CHILDHOOD_GAMES,
    })


@flask_app.route("/health")
def flask_health():
    return jsonify({"status": "ok"})
