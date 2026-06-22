CREATE DATABASE ctf_platform;

\c ctf_platform;

CREATE TABLE players (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    tokens INTEGER DEFAULT 100,
    total_score INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE challenges (
    id SERIAL PRIMARY KEY,
    zone VARCHAR(20) NOT NULL,        -- 'crypto','web','forensics','database'
    title VARCHAR(100) NOT NULL,
    description TEXT,
    flag VARCHAR(255) NOT NULL,       -- hashed flag
    difficulty INTEGER DEFAULT 1,    -- 1=easy, 2=medium, 3=hard
    base_points INTEGER DEFAULT 100,
    token_cost INTEGER DEFAULT 10     -- tokens to unlock a hint
);

CREATE TABLE submissions (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id),
    challenge_id INTEGER REFERENCES challenges(id),
    submitted_flag VARCHAR(255),
    is_correct BOOLEAN,
    submitted_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE token_transactions (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id),
    amount INTEGER,                   -- positive=earned, negative=spent
    reason VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE ai_sessions (
    id SERIAL PRIMARY KEY,
    player_id INTEGER REFERENCES players(id),
    challenge_id INTEGER REFERENCES challenges(id),
    hint_level INTEGER DEFAULT 0,
    difficulty_adjustment INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT NOW()
);

CREATE TABLE leaderboard_cache (
    player_id INTEGER REFERENCES players(id) PRIMARY KEY,
    username VARCHAR(50),
    total_score INTEGER,
    solved_count INTEGER,
    last_updated TIMESTAMP DEFAULT NOW()
);