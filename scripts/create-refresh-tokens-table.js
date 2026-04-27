// scripts/create-refresh-tokens-table.js
const sql = require('../db.js');

async function createRefreshTokensTable() {
  try {
    console.log('📊 Creating refresh_tokens table...');
    
    await sql`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token VARCHAR(500) UNIQUE NOT NULL,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        is_revoked BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    console.log('✅ Refresh tokens table created!');
    
    // Indexes for faster lookups
    await sql`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id)`;
    console.log('✅ Indexes created');
    
    sql.end();
  } catch (err) {
    console.log('❌ Error:', err.message);
    sql.end();
  }
}

createRefreshTokensTable();