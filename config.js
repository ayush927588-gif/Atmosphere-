// Paste from Supabase > Project Settings > API. Use the anon key only, never service_role.
const db = supabase.createClient('https://hwoshhnxfuftpjhmfuau.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh3b3NoaG54ZnVmdHBqaG1mdWF1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MTkyNTYsImV4cCI6MjExMzA5NTI1Nn0.5p5X3IxQ0lw9NAl34tEoYnM3GvWKydTR1p4wIO7oAB8');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
