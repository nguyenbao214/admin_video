/**
 * Supabase JS client (dùng SUPABASE_URL & SUPABASE_PUBLISHABLE_KEY từ .env).
 * Kết nối dữ liệu chính qua PostgreSQL Pool trong server/db.js.
 */
require('dotenv').config({ quiet: true });
const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

const supabase = url && key ? createClient(url, key) : null;

module.exports = { supabase };
