-- Enable RLS
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_closings ENABLE ROW LEVEL SECURITY;
ALTER TABLE distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Policies: user can only access their own data
CREATE POLICY "Users can view own participants" ON participants
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own transactions" ON transactions
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own closings" ON monthly_closings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own distributions" ON distributions
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view own settings" ON settings
  FOR ALL USING (auth.uid() = user_id);
