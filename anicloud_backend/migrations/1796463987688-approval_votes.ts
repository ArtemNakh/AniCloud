import type { MigrationInterface, QueryRunner } from 'typeorm';

// /**
//      * Таблиця `approval_votes` зберігає індивідуальні голоси учасників голосування
//      * по кожному запиту з `approval_request` (один голос від одного користувача на один запит).
//      */
//     await queryRunner.query(`
//       CREATE TABLE IF NOT EXISTS approval_votes (
//         -- Унікальний ідентифікатор голосу
//         id INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,

//         -- ID запиту з `approval_request`, за який віддано голос
//         request_id INTEGER UNSIGNED NOT NULL,

//         -- ID користувача, який проголосував (посилається на users.id)
//         voter_id INTEGER UNSIGNED NOT NULL,

//         -- Рішення голосуючого: APPROVE ("за") або REJECT ("проти")
//         decision ENUM('APPROVE', 'REJECT') NOT NULL,

//         -- Необов'язковий коментар / причина рішення (до 500 символів)
//         comment VARCHAR(500) NULL,

//         -- Дата і час, коли було віддано голос
//         created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

//         PRIMARY KEY (id),

//         -- Гарантує, що один користувач (voter_id) може проголосувати за один запит (request_id) лише один раз
//         UNIQUE KEY uq_approval_votes_request_voter (request_id, voter_id),

//         -- Прискорює вибірку історії голосів конкретного користувача
//         INDEX idx_approval_votes_voter (voter_id),

//         -- При видаленні запиту автоматично видаляє пов'язані голоси (CASCADE)
//         CONSTRAINT fk_approval_votes_request
//           FOREIGN KEY (request_id) REFERENCES approval_request(id)
//           ON DELETE CASCADE ON UPDATE CASCADE,

//         -- Забороняє видалити користувача (RESTRICT), якщо за ним закріплені голоси в аудиті
//         CONSTRAINT fk_approval_votes_voter
//           FOREIGN KEY (voter_id) REFERENCES users(id)
//           ON DELETE RESTRICT ON UPDATE CASCADE
//       ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
//     `);

export class ApprovalVotes1796463987688 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
        CREATE TABLE IF NOT EXISTS approval_votes (
            id INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
            request_id INTEGER UNSIGNED NOT NULL,
            voter_id INTEGER UNSIGNED NOT NULL,
            decision ENUM('APPROVE', 'REJECT') NOT NULL,
            comment VARCHAR(500) NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            UNIQUE KEY uq_approval_votes_request_voter (request_id, voter_id),
            INDEX idx_approval_votes_voter (voter_id),
            CONSTRAINT fk_approval_votes_request
            FOREIGN KEY (request_id) REFERENCES approval_requests(id)
            ON DELETE CASCADE ON UPDATE CASCADE,
            CONSTRAINT fk_approval_votes_voter
            FOREIGN KEY (voter_id) REFERENCES users(id)
            ON DELETE RESTRICT ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS approval_votes`);
  }
}
