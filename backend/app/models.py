from datetime import datetime
from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Index,
    BigInteger, Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Source(Base):
    __tablename__ = "sources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    kind: Mapped[str] = mapped_column(String(32), default="tg_channel", nullable=False)  # tg_channel | tg_chat
    username: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="active", nullable=False, index=True)  # active | pending_join | paused | dead
    web_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_post_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    last_fetched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    raw_posts: Mapped[list["RawPost"]] = relationship(back_populates="source")


class RawPost(Base):
    __tablename__ = "raw_posts"
    __table_args__ = (
        UniqueConstraint("source_id", "external_id", name="uq_raw_post_source_ext"),
        Index("ix_raw_posts_status_fetched", "status", "fetched_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    source_id: Mapped[int] = mapped_column(ForeignKey("sources.id", ondelete="CASCADE"), nullable=False)
    external_id: Mapped[int] = mapped_column(Integer, nullable=False)
    source_url: Mapped[str] = mapped_column(String(512), nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    published_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    status: Mapped[str] = mapped_column(String(32), default="pending", nullable=False)
    decision_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    decision_label: Mapped[str | None] = mapped_column(String(64), nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    source: Mapped["Source"] = relationship(back_populates="raw_posts")


class Vacancy(Base):
    __tablename__ = "vacancies"
    __table_args__ = (
        Index("ix_vacancies_published_at", "published_at"),
        Index("ix_vacancies_expires_at", "expires_at"),
        Index("ix_vacancies_role_format", "role_category", "work_format"),
        Index("ix_vacancies_tags_gin", "tags", postgresql_using="gin"),
        Index("ix_vacancies_contract_types_gin", "contract_types", postgresql_using="gin"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    raw_post_id: Mapped[int | None] = mapped_column(ForeignKey("raw_posts.id", ondelete="SET NULL"), unique=True, nullable=True)
    source_url: Mapped[str] = mapped_column(String(512), nullable=False)
    apply_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    contact: Mapped[str | None] = mapped_column(String(255), nullable=True)

    title: Mapped[str] = mapped_column(String(255), nullable=False)
    task_summary: Mapped[str] = mapped_column(Text, nullable=False)
    company: Mapped[str | None] = mapped_column(String(255), nullable=True)

    role_category: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    grade: Mapped[str] = mapped_column(String(32), default="any", nullable=False)
    work_format: Mapped[str] = mapped_column(String(32), default="unknown", nullable=False)
    employment_type: Mapped[str] = mapped_column(String(32), default="fulltime", nullable=False, index=True)
    contract_types: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list, nullable=False)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    country_code: Mapped[str | None] = mapped_column(String(8), nullable=True)
    office_address: Mapped[str | None] = mapped_column(String(512), nullable=True)
    geo_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    geo_lon: Mapped[float | None] = mapped_column(Float, nullable=True)
    metro: Mapped[str | None] = mapped_column(String(255), nullable=True)

    salary_from: Mapped[int | None] = mapped_column(Integer, nullable=True)
    salary_to: Mapped[int | None] = mapped_column(Integer, nullable=True)
    salary_currency: Mapped[str | None] = mapped_column(String(8), nullable=True)

    is_english: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    tags: Mapped[list[str]] = mapped_column(ARRAY(Text), default=list, nullable=False)
    details: Mapped[str] = mapped_column(Text, nullable=False)
    fit_quiz: Mapped[list | None] = mapped_column(JSONB, nullable=True)

    dedup_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    embedding: Mapped[list[float] | None] = mapped_column(Vector(768), nullable=True)

    published_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class AiUsage(Base):
    __tablename__ = "ai_usage"
    __table_args__ = (
        Index("ix_ai_usage_created_model", "created_at", "model"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    model: Mapped[str] = mapped_column(String(64), nullable=False)
    input_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    output_tokens: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    cost_usd: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    latency_ms: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    ok: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class Company(Base):
    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name_key: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    matched: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    legal_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    inn: Mapped[str | None] = mapped_column(String(32), nullable=True)
    okved: Mapped[str | None] = mapped_column(String(32), nullable=True)
    is_it_okved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reg_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    city: Mapped[str | None] = mapped_column(String(128), nullable=True)
    status: Mapped[str | None] = mapped_column(String(32), nullable=True)
    employee_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    revenue_rub: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    profit_rub: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    finance_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    okved_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    website_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    site_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    company_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    is_it_accredited: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    engineering_links: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    hiring_benefits: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    fns_extra: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    site_office_address: Mapped[str | None] = mapped_column(String(512), nullable=True)
    site_office_lat: Mapped[float | None] = mapped_column(Float, nullable=True)
    site_office_lon: Mapped[float | None] = mapped_column(Float, nullable=True)
    site_office_metro: Mapped[str | None] = mapped_column(String(255), nullable=True)
    site_office_city: Mapped[str | None] = mapped_column(String(128), nullable=True)
    site_office_source_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    site_office_checked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    site_enriched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)
