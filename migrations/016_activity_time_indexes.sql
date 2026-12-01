-- Each ALTER is atomic, but the migration ledger is written after all three.
-- Skip completed ALTERs if the process stopped before recording this migration.
SET @activity_index_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA='jungol_bada' AND TABLE_NAME='score_history' AND INDEX_NAME='idx_score_created_at'),
  'DO 0',
  'ALTER TABLE jungol_bada.score_history
    ADD INDEX idx_score_created_at (created_at), ALGORITHM=INPLACE, LOCK=NONE'
);
PREPARE activity_index_ddl FROM @activity_index_ddl;
EXECUTE activity_index_ddl;
DEALLOCATE PREPARE activity_index_ddl;

SET @activity_index_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA='boj_bada' AND TABLE_NAME='score_history' AND INDEX_NAME='idx_boj_score_time'),
  'DO 0',
  'ALTER TABLE boj_bada.score_history
    ADD INDEX idx_boj_score_time (created_at), ALGORITHM=INPLACE, LOCK=NONE'
);
PREPARE activity_index_ddl FROM @activity_index_ddl;
EXECUTE activity_index_ddl;
DEALLOCATE PREPARE activity_index_ddl;

SET @activity_index_ddl = IF(
  EXISTS (SELECT 1 FROM information_schema.STATISTICS
          WHERE TABLE_SCHEMA='boj_bada' AND TABLE_NAME='problem' AND INDEX_NAME='idx_boj_problem_first_time'),
  'DO 0',
  'ALTER TABLE boj_bada.problem
    ADD INDEX idx_boj_problem_first_time (repeatation, verdict, submitted_at),
    ADD INDEX idx_boj_problem_user_first_time (user_id, repeatation, verdict, submitted_at),
    ALGORITHM=INPLACE, LOCK=NONE'
);
PREPARE activity_index_ddl FROM @activity_index_ddl;
EXECUTE activity_index_ddl;
DEALLOCATE PREPARE activity_index_ddl;
