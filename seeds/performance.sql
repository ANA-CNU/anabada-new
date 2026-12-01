-- Applies only to the performance Compose project, after the demo fixture.
USE boj_bada;
SET time_zone = '+00:00';
SET @now = UTC_TIMESTAMP();
SET @month = DATE(UTC_TIMESTAMP() + INTERVAL 9 HOUR) - INTERVAL (DAY(UTC_TIMESTAMP() + INTERVAL 9 HOUR) - 1) DAY;
SET @month_start = @month - INTERVAL 9 HOUR;
SET @previous = DATE_SUB(@month, INTERVAL 1 MONTH) - INTERVAL 9 HOUR;

CREATE TEMPORARY TABLE perf_sequence (n INT PRIMARY KEY);
INSERT INTO perf_sequence (n)
WITH RECURSIVE seq AS (SELECT 1 AS n UNION ALL SELECT n + 1 FROM seq WHERE n < 1000)
SELECT n FROM seq;
CREATE TEMPORARY TABLE perf_slots AS SELECT n FROM perf_sequence WHERE n <= 200;

START TRANSACTION;
INSERT INTO user (id, handle, korean_name, corrects, submissions, solution, initial_submission_id, tier)
SELECT 200000 + n, CONCAT('perf', LPAD(n, 4, '0')), CONCAT('성능 회원 ', LPAD(n, 4, '0')),
       200, 200, 20000000 + n * 200, 20000000 + n * 200, 6 + MOD(n, 25)
FROM perf_sequence;

-- The 200 slots give each member current-month, older, and repeated date windows.
INSERT INTO problem (id, user_id, problem, problem_name, problem_tier, submitted_at, level, repeatation, verdict, external_submission_id, score)
SELECT 2000000 + (member.n - 1) * 200 + slot.n, 200000 + member.n,
       5000 + MOD(member.n * 13 + slot.n, 2000), CONCAT('성능 문제 ', 5000 + MOD(member.n * 13 + slot.n, 2000)),
       1 + MOD(member.n + slot.n, 30),
       CASE WHEN slot.n <= 50 THEN @now - INTERVAL (MOD(member.n * 7 + slot.n * 13, GREATEST(1, TIMESTAMPDIFF(MINUTE, @month_start, @now)))) MINUTE
            ELSE @now - INTERVAL (1 + MOD(member.n + slot.n * 13, 365)) DAY END,
       MOD(slot.n, 4), 0, 'accepted', 20000000 + (member.n - 1) * 200 + slot.n, 0
FROM perf_sequence member CROSS JOIN perf_slots slot;

INSERT INTO score_history (id, user_id, `desc`, bias, rule_type, problem_id, created_at)
SELECT 3000000 + (member.n - 1) * 100 + slot.n, p.user_id, 'Synthetic performance entry', MOD(slot.n, 5) + 1,
       'custom', p.id, p.submitted_at
FROM perf_sequence member JOIN perf_slots slot ON slot.n <= 100
JOIN problem p ON p.id = 2000000 + (member.n - 1) * 200 + slot.n;

INSERT INTO user_bias_total (user_id, score_month, total_point, updated_at)
SELECT user_id, @month, SUM(bias), @now FROM score_history
WHERE id BETWEEN 3000001 AND 3100000 AND created_at >= @month_start
GROUP BY user_id;

INSERT INTO ranking_boards (id, title, created_at, is_active)
VALUES (4000001, '성능 순위 이전', @previous + INTERVAL 14 DAY, 0),
       (4000002, '성능 순위 현재', @now, 1);
INSERT INTO ranked_users (id, board_id, `rank`, user_id)
SELECT 4000000 + board.offset_by * 1000 + member.n, 4000001 + board.offset_by,
       IF(board.offset_by = 0, member.n, 1001 - member.n), 200000 + member.n
FROM perf_sequence member CROSS JOIN (SELECT 0 AS offset_by UNION ALL SELECT 1) board;

INSERT INTO board_post (id, author_id, author_name, title, excerpt, body_key, created_at, updated_at)
SELECT CONCAT('bada0000-0000-4000-8000-', LPAD(posts.n, 12, '0')), 200000 + MOD(posts.n - 1, 1000) + 1,
       '성능 회원', CONCAT(IF(MOD(posts.n, 4) = 0, 'Performance Graph ', 'Performance Practice '), posts.n),
       'Synthetic post for list and search performance', CONCAT('performance/post-', posts.n),
       @now - INTERVAL posts.n HOUR, @now - INTERVAL posts.n HOUR
FROM (SELECT sequence.n + suffix.offset_by AS n FROM perf_sequence sequence
      CROSS JOIN (SELECT 0 AS offset_by UNION ALL SELECT 1000) suffix) posts;

INSERT INTO board_post_tag (post_id, tag)
SELECT id, IF(title LIKE 'Performance Graph %', 'graph', 'practice') FROM board_post
WHERE id BETWEEN 'bada0000-0000-4000-8000-000000000001' AND 'bada0000-0000-4000-8000-000000002000';

INSERT INTO anabada.local_fixture_state (name) VALUES ('load-perf-v1');
COMMIT;
