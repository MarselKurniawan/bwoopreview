-- Exercises the same random generator used by claim_daily_checkin, without changing member data.
DO $$
DECLARE
  reward integer;
  smallest integer := 500;
  largest integer := 0;
BEGIN
  FOR sample IN 1..10000 LOOP
    reward := public.random_checkin_reward();
    IF reward < 100 OR reward >= 500 THEN
      RAISE EXCEPTION 'Hadiah harus di bawah Rp500: %', reward;
    END IF;
    smallest := least(smallest, reward);
    largest := greatest(largest, reward);
  END LOOP;
  IF smallest = largest THEN
    RAISE EXCEPTION 'Hadiah harus tetap acak';
  END IF;
END $$;