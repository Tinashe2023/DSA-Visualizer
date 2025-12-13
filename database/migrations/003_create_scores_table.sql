-- Create scores table
CREATE TABLE IF NOT EXISTS scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    player_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    module_id VARCHAR(100) NOT NULL,
    base_score INTEGER NOT NULL,
    time_penalty INTEGER DEFAULT 0,
    hint_penalty INTEGER DEFAULT 0,
    accuracy_bonus INTEGER DEFAULT 0,
    final_score INTEGER NOT NULL,
    time_spent INTEGER, -- in seconds
    hints_used INTEGER DEFAULT 0,
    submission_data JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_scores_room_id ON scores(room_id);
CREATE INDEX idx_scores_player_id ON scores(player_id);
CREATE INDEX idx_scores_module_id ON scores(module_id);
CREATE INDEX idx_scores_final_score ON scores(final_score DESC);
