import os
from datetime import datetime, timezone
from fastapi import FastAPI, Depends, HTTPException
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text, func
from sqlalchemy.orm import Session
from a2wsgi import WSGIMiddleware

from app.config import APP_NAME
from app.database import Base, engine, get_db
from app.models import User, GameScore, UserInventory
from app.schemas import RegisterRequest, LoginRequest, TokenResponse, ScoreSubmitRequest, StoreActionRequest
from app.auth import hash_password, verify_password, create_access_token, get_current_user
from flask_arcade.app import flask_app, CHILDHOOD_GAMES

Base.metadata.create_all(bind=engine)

app = FastAPI(title=APP_NAME, version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC_DIR = os.path.join(BASE_DIR, "static")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.mount("/flask-arcade", WSGIMiddleware(flask_app))

AVATAR_STORE = [
    {"slug": "rookie-badge", "name": "Rookie Star Badge", "icon": "⭐", "price": 0, "tag": "Starter Title"},
    {"slug": "neon-knight", "name": "Rainbow Pixel Knight", "icon": "🦄", "price": 400, "tag": "Hero Avatar"},
    {"slug": "snake-charmer", "name": "Golden Dragon Emblem", "icon": "🐲", "price": 750, "tag": "Legendary Crest"},
    {"slug": "grandmaster-2048", "name": "Super Brain Crown", "icon": "👑", "price": 1200, "tag": "Champion Title"},
    {"slug": "minesweeper-ace", "name": "Rocket Explorer Badge", "icon": "🚀", "price": 1600, "tag": "Elite Badge"},
]


def get_rank_title(xp: int) -> str:
    if xp >= 1000:
        return "Arcade Champion"
    if xp >= 500:
        return "Super Challenger"
    if xp >= 200:
        return "Star Explorer"
    return "Junior Adventurer"


def serialize_user(user: User, db: Session) -> dict:
    equipped_item = (
        db.query(UserInventory)
        .filter(UserInventory.user_id == user.id, UserInventory.equipped.is_(True))
        .first()
    )
    win_rate = round((user.wins / user.matches_played) * 100, 1) if user.matches_played > 0 else 0.0
    return {
        "id": user.id,
        "full_name": user.full_name,
        "gamer_tag": user.gamer_tag,
        "email": user.email,
        "region": user.region,
        "coins": user.coins,
        "xp": user.xp,
        "level": (user.xp // 100) + 1,
        "rank_title": get_rank_title(user.xp),
        "wins": user.wins,
        "matches_played": user.matches_played,
        "win_rate_pct": win_rate,
        "equipped_badge": equipped_item.item_name if equipped_item else "Rookie Star Badge",
    }


@app.get("/", response_class=HTMLResponse)
def index():
    return FileResponse(os.path.join(STATIC_DIR, "index.html"))


@app.get("/api/health")
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception as exc:
        db_status = f"error: {str(exc)[:80]}"
    return {
        "status": "ok",
        "app": APP_NAME,
        "database": db_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/auth/register", response_model=TokenResponse)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email_clean = payload.email.lower().strip()
    tag_clean = payload.gamer_tag.strip()

    if db.query(User).filter(User.email == email_clean).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    if db.query(User).filter(func.lower(User.gamer_tag) == tag_clean.lower()).first():
        raise HTTPException(status_code=400, detail="This Gamer Tag is already taken.")

    new_user = User(
        full_name=payload.full_name.strip(),
        gamer_tag=tag_clean,
        email=email_clean,
        region=payload.region.strip() or "India",
        password_hash=hash_password(payload.password),
        coins=1500,
        xp=0,
    )
    db.add(new_user)
    db.flush()

    starter = UserInventory(
        user_id=new_user.id,
        item_slug="rookie-badge",
        item_name="Rookie Star Badge",
        equipped=True,
    )
    db.add(starter)
    db.commit()
    db.refresh(new_user)

    token = create_access_token({"sub": str(new_user.id)})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(new_user, db)}


@app.post("/api/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email_clean = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user, db)}


@app.get("/api/auth/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return serialize_user(current_user, db)


@app.get("/api/gaming/dashboard")
def gaming_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    recent_scores = (
        db.query(GameScore)
        .filter(GameScore.user_id == current_user.id)
        .order_by(GameScore.played_at.desc())
        .limit(15)
        .all()
    )

    best_by_game_rows = (
        db.query(GameScore.game_slug, func.max(GameScore.score))
        .filter(GameScore.user_id == current_user.id)
        .group_by(GameScore.game_slug)
        .all()
    )
    best_map = {slug: high_score for slug, high_score in best_by_game_rows}

    owned_rows = db.query(UserInventory).filter(UserInventory.user_id == current_user.id).all()
    owned_map = {row.item_slug: row.equipped for row in owned_rows}

    store_items = [
        {
            **item,
            "owned": item["slug"] in owned_map,
            "equipped": owned_map.get(item["slug"], False),
        }
        for item in AVATAR_STORE
    ]

    games_enriched = [
        {
            **g,
            "personal_best": best_map.get(g["slug"], 0),
        }
        for g in CHILDHOOD_GAMES
    ]

    leaderboard_rows = (
        db.query(User)
        .order_by(User.xp.desc(), User.coins.desc())
        .limit(10)
        .all()
    )

    return {
        "user": serialize_user(current_user, db),
        "games": games_enriched,
        "store": store_items,
        "recent_scores": [
            {
                "id": s.id,
                "game_slug": s.game_slug,
                "game_title": s.game_title,
                "score": s.score,
                "outcome": s.outcome,
                "coins_earned": s.coins_earned,
                "xp_earned": s.xp_earned,
                "played_at": s.played_at.isoformat() if s.played_at else None,
            }
            for s in recent_scores
        ],
        "leaderboard": [
            {
                "gamer_tag": u.gamer_tag,
                "region": u.region,
                "level": (u.xp // 100) + 1,
                "xp": u.xp,
                "wins": u.wins,
                "coins": u.coins,
            }
            for u in leaderboard_rows
        ],
    }


@app.post("/api/games/score")
def submit_game_score(
    payload: ScoreSubmitRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    coins_earned = min(250, max(20, payload.score // 5))
    xp_earned = min(100, max(15, payload.score // 8))
    is_win = any(word in payload.outcome.lower() for word in ("won", "win", "cleared", "solved"))

    entry = GameScore(
        user_id=current_user.id,
        game_slug=payload.game_slug,
        game_title=payload.game_title,
        score=payload.score,
        outcome=payload.outcome,
        coins_earned=coins_earned,
        xp_earned=xp_earned,
        notes=payload.notes,
    )
    db.add(entry)
    current_user.coins += coins_earned
    current_user.xp += xp_earned
    current_user.matches_played += 1
    if is_win:
        current_user.wins += 1

    db.commit()
    db.refresh(current_user)

    return {
        "message": f"Awesome! +{coins_earned} Gold Coins & +{xp_earned} XP earned!",
        "user": serialize_user(current_user, db),
    }


@app.post("/api/store/action")
def store_action(
    payload: StoreActionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    catalog_item = next((i for i in AVATAR_STORE if i["slug"] == payload.item_slug), None)
    if not catalog_item:
        raise HTTPException(status_code=404, detail="Store item not found.")

    existing = (
        db.query(UserInventory)
        .filter(UserInventory.user_id == current_user.id, UserInventory.item_slug == payload.item_slug)
        .first()
    )

    if payload.action == "buy":
        if existing:
            raise HTTPException(status_code=400, detail="You already own this item.")
        if current_user.coins < catalog_item["price"]:
            raise HTTPException(status_code=400, detail=f"Need {catalog_item['price']} coins to unlock.")
        current_user.coins -= catalog_item["price"]
        db.query(UserInventory).filter(UserInventory.user_id == current_user.id).update({"equipped": False})
        inv = UserInventory(
            user_id=current_user.id,
            item_slug=catalog_item["slug"],
            item_name=catalog_item["name"],
            equipped=True,
        )
        db.add(inv)
        db.commit()
        return {"message": f"Unlocked & equipped {catalog_item['name']}!"}

    if payload.action == "equip":
        if not existing:
            raise HTTPException(status_code=400, detail="Unlock this item before equipping it.")
        db.query(UserInventory).filter(UserInventory.user_id == current_user.id).update({"equipped": False})
        existing.equipped = True
        db.commit()
        return {"message": f"Equipped {catalog_item['name']}!"}
