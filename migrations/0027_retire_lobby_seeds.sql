-- Only the retired shared wallet, cosmetic shop and weekly seed rankings.
-- Leave per-game saves, wardrobeGoals, avatarV4, sproutPower and season tables intact.
UPDATE student_accounts
SET state_json=json_remove(state_json,'$.seeds','$.inventory','$.equipped','$.avatarSeeds','$.extras.claimed'),
    state_revision=state_revision+1
WHERE CASE WHEN json_valid(state_json) THEN
  json_type(state_json,'$.seeds') IS NOT NULL OR
  json_type(state_json,'$.inventory') IS NOT NULL OR
  json_type(state_json,'$.equipped') IS NOT NULL OR
  json_type(state_json,'$.extras.claimed') IS NOT NULL OR
  json_type(state_json,'$.avatarSeeds') IS NOT NULL
ELSE 0 END;

UPDATE class_teacher_accounts
SET state_json=json_remove(state_json,'$.seeds','$.inventory','$.equipped','$.avatarSeeds','$.extras.claimed'),
    state_revision=state_revision+1
WHERE CASE WHEN json_valid(state_json) THEN
  json_type(state_json,'$.seeds') IS NOT NULL OR
  json_type(state_json,'$.inventory') IS NOT NULL OR
  json_type(state_json,'$.equipped') IS NOT NULL OR
  json_type(state_json,'$.extras.claimed') IS NOT NULL OR
  json_type(state_json,'$.avatarSeeds') IS NOT NULL
ELSE 0 END;

DROP TABLE IF EXISTS student_seed_weekly;
