-- Manual operation only, after deployment. No coin balance, teacher or gameplay changes.
UPDATE student_accounts
SET state_json = json_remove(state_json, '$.avatarInventory', '$.avatarEquipped',
                            '$.avatarPurchaseCount', '$.avatarSeeds'),
    state_revision = state_revision + 1
WHERE CASE WHEN json_valid(state_json) THEN
  json_type(state_json, '$.avatarInventory') IS NOT NULL OR
  json_type(state_json, '$.avatarEquipped') IS NOT NULL OR
  json_type(state_json, '$.avatarPurchaseCount') IS NOT NULL OR
  json_type(state_json, '$.avatarSeeds') IS NOT NULL
ELSE 0 END;
