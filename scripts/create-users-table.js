// scripts/create-users-table.js
const sql = require('../db.js');

async function createUsersTable() {
  try {
    console.log('📊 Creating users table...');
    
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY,
        github_id VARCHAR(50) UNIQUE NOT NULL,
        username VARCHAR(100) NOT NULL,
        email VARCHAR(255),
        avatar_url VARCHAR(500),
        role VARCHAR(20) DEFAULT 'analyst' CHECK (role IN ('admin', 'analyst')),
        is_active BOOLEAN DEFAULT true,
        last_login_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `;
    
    console.log('✅ Users table created!');
    
    await sql`CREATE INDEX IF NOT EXISTS idx_users_github_id ON users(github_id)`;
    console.log('✅ Index created on github_id');
    
    await sql.end();
    console.log('🔌 Connection closed');
    process.exit(0);  // ← ADD THIS: Force exit
    
  } catch (err) {
    console.log('❌ Error:', err.message);
    await sql.end();
    process.exit(1);  // ← ADD THIS: Force exit on error
  }
}

createUsersTable();