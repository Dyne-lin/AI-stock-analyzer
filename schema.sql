-- Supabase Database Schema
-- Run this SQL in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS stock_analysis (
  id BIGSERIAL PRIMARY KEY,
  symbol VARCHAR(10) NOT NULL,
  price DECIMAL(15, 2) NOT NULL,
  open DECIMAL(15, 2) NOT NULL,
  high DECIMAL(15, 2) NOT NULL,
  low DECIMAL(15, 2) NOT NULL,
  volume VARCHAR(20) NOT NULL,
  change DECIMAL(10, 2) NOT NULL,
  change_percent VARCHAR(15) NOT NULL,
  summary TEXT NOT NULL,
  sentiment VARCHAR(10) NOT NULL CHECK (sentiment IN ('Bullish', 'Neutral', 'Bearish')),
  risk_level VARCHAR(10) NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
  analyzed_at TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stock_symbol ON stock_analysis(symbol);
CREATE INDEX IF NOT EXISTS idx_analyzed_at ON stock_analysis(analyzed_at DESC);