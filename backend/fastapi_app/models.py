from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import BigInteger, Date, DateTime, ForeignKey, Integer, Numeric, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    telegram_id: Mapped[int] = mapped_column(BigInteger, unique=True, index=True, nullable=False)
    username: Mapped[str | None] = mapped_column(String(255))
    first_name: Mapped[str | None] = mapped_column(String(255))
    last_name: Mapped[str | None] = mapped_column(String(255))
    coin_balance: Mapped[int] = mapped_column(Integer, nullable=False, default=100, server_default="100")
    free_spins: Mapped[int] = mapped_column(Integer, nullable=False, default=3, server_default="3")
    last_login_date: Mapped[date | None] = mapped_column(Date)
    login_streak: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    longest_streak: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    referred_by: Mapped[int | None] = mapped_column(BigInteger, ForeignKey("users.id"))
    referral_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    total_spins: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    vip_tier: Mapped[str] = mapped_column(String(20), nullable=False, default="bronze", server_default="bronze")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    gifts: Mapped[list["Gift"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    transactions: Mapped[list["Transaction"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    spin_results: Mapped[list["SpinResult"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    ton_payments: Mapped[list["TonPayment"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    referral_rewards_sent: Mapped[list["ReferralReward"]] = relationship(
        foreign_keys="ReferralReward.referrer_id", back_populates="referrer"
    )
    referral_rewards_received: Mapped[list["ReferralReward"]] = relationship(
        foreign_keys="ReferralReward.referred_id", back_populates="referred"
    )
    leaderboard_entries: Mapped[list["LeaderboardWeekly"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class Gift(Base):
    __tablename__ = "gifts"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    prize_name: Mapped[str] = mapped_column(String(255), nullable=False)
    prize_type: Mapped[str] = mapped_column(String(50), nullable=False)
    prize_value: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    won_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    user: Mapped[User] = relationship(back_populates="gifts")


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    transaction_type: Mapped[str] = mapped_column(String(50), nullable=False)
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    user: Mapped[User] = relationship(back_populates="transactions")


class SpinResult(Base):
    __tablename__ = "spin_results"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    cost: Mapped[int] = mapped_column(Integer, nullable=False, default=5, server_default="5")
    prize_won: Mapped[str | None] = mapped_column(String(255))
    coins_won: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    user: Mapped[User] = relationship(back_populates="spin_results")


class TonPayment(Base):
    __tablename__ = "ton_payments"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        BigInteger, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    amount_ton: Mapped[Decimal] = mapped_column(Numeric(18, 9), nullable=False)
    coins_purchased: Mapped[int] = mapped_column(Integer, nullable=False)
    tx_hash: Mapped[str | None] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending", server_default="pending")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    user: Mapped[User] = relationship(back_populates="ton_payments")


class ReferralReward(Base):
    __tablename__ = "referral_rewards"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    referrer_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id"), nullable=False)
    referred_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id"), nullable=False)
    coins_awarded: Mapped[int] = mapped_column(Integer, nullable=False, default=50, server_default="50")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    referrer: Mapped[User] = relationship(foreign_keys=[referrer_id], back_populates="referral_rewards_sent")
    referred: Mapped[User] = relationship(foreign_keys=[referred_id], back_populates="referral_rewards_received")


class LeaderboardWeekly(Base):
    __tablename__ = "leaderboard_weekly"
    __table_args__ = (UniqueConstraint("user_id", "week_start", name="uq_leaderboard_weekly_user_week"),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("users.id"), nullable=False)
    week_start: Mapped[date] = mapped_column(Date, nullable=False)
    coins_won: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    spin_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")

    user: Mapped[User] = relationship(back_populates="leaderboard_entries")
