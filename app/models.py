from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from app.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    gamer_tag = Column(String(60), unique=True, index=True, nullable=False)
    email = Column(String(180), unique=True, index=True, nullable=False)
    region = Column(String(100), default="India")
    password_hash = Column(String(255), nullable=False)
    coins = Column(Integer, default=1500)
    xp = Column(Integer, default=0)
    wins = Column(Integer, default=0)
    matches_played = Column(Integer, default=0)
    created_at = Column(DateTime, default=utcnow)

    scores = relationship("GameScore", back_populates="player", cascade="all, delete-orphan")
    unlocked_items = relationship("UserInventory", back_populates="owner", cascade="all, delete-orphan")


class GameScore(Base):
    __tablename__ = "game_scores"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    game_slug = Column(String(60), index=True, nullable=False)
    game_title = Column(String(100), nullable=False)
    score = Column(Integer, default=0)
    outcome = Column(String(40), default="Completed")
    coins_earned = Column(Integer, default=0)
    xp_earned = Column(Integer, default=0)
    notes = Column(Text, nullable=True)
    played_at = Column(DateTime, default=utcnow)

    player = relationship("User", back_populates="scores")


class UserInventory(Base):
    __tablename__ = "user_inventory"
    __table_args__ = (UniqueConstraint("user_id", "item_slug", name="uq_user_item"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    item_slug = Column(String(60), nullable=False)
    item_name = Column(String(100), nullable=False)
    equipped = Column(Boolean, default=False)
    acquired_at = Column(DateTime, default=utcnow)

    owner = relationship("User", back_populates="unlocked_items")
