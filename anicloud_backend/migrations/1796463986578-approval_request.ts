import type { MigrationInterface, QueryRunner } from 'typeorm';

// /**
//      * Таблиця `approval_request` зберігає самі запити на зміни, які проходять голосування
//      * (створення/оновлення/видалення фільму, зміна жанрів, зміна ролей користувачів тощо).
//      * Доки запит має статус PENDING, цільові таблиці не змінюються.
//      */
//     await queryRunner.query(`
//       CREATE TABLE IF NOT EXISTS approval_request (
//         -- Унікальний ідентифікатор запиту на голосування (автоінкремент, беззнакове ціле)
//         id INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,

//         -- Тип дії, що пропонується (наприклад: MOVIE_CREATE, MOVIE_UPDATE, MOVIE_DELETE, GENRE_UPDATE, USER_ROLE_UPDATE)
//         action_type VARCHAR(64) NOT NULL,

//         -- Тип цільової сутності, до якої застосовується дія (наприклад: MOVIE, GENRE, USER)
//         target_type VARCHAR(32) NOT NULL,

//         -- ID існуючої цільової сутності (наприклад, id фільму або користувача); NULL для створення нової сутності
//         target_id INTEGER UNSIGNED NULL,

//         -- ID користувача, який ініціював запит (посилається на users.id)
//         requester_id INTEGER UNSIGNED NOT NULL,

//         -- JSON-пакет із даними для виконання дії після схвалення (нові поля, список змін, параметри створення)
//         payload JSON NOT NULL,

//         -- Поточний життєвий цикл запиту:
//         -- PENDING   — очікує голосів
//         -- APPROVED  — набрано потрібну кількість голосів "ЗА", зміни застосовано
//         -- REJECTED  — набрано критичну кількість голосів "ПРОТИ", запит відхилено
//         -- CANCELLED — скасовано ініціатором або системою
//         -- EXPIRED   — сплив термін дії (expires_at) без фінального рішення
//         status ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED')
//           NOT NULL DEFAULT 'PENDING',

//         -- Мінімальна кількість голосів APPROVE для затвердження запиту
//         required_approvals TINYINT UNSIGNED NOT NULL DEFAULT 2,

//         -- Кількість голосів REJECT, після якої запит автоматично вважається відхиленим
//         required_rejections TINYINT UNSIGNED NOT NULL DEFAULT 1,

//         -- Дата і час, після яких запит вважається простроченим (NULL — без обмеження часу)
//         expires_at DATETIME NULL,

//         -- Дата і час фінального вирішення запиту (переходу у APPROVED / REJECTED / CANCELLED / EXPIRED)
//         resolved_at DATETIME NULL,

//         -- Дата і час створення запиту
//         created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

//         -- Дата і час останнього оновлення запису
//         updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

//         PRIMARY KEY (id),

//         -- Прискорює вибірку активних/фільтрованих запитів у черзі голосування з сортуванням за датою створення
//         INDEX idx_approval_request_status_created (status, created_at),

//         -- Прискорює пошук усіх запитів щодо конкретної сутності (наприклад, усіх голосувань по фільму #42)
//         INDEX idx_approval_request_target (target_type, target_id),

//         -- Прискорює пошук запитів, створених конкретним користувачем
//         INDEX idx_approval_request_requester (requester_id),

//         -- Забороняє видалити користувача (RESTRICT), якщо він є автором запитів; при зміні id оновлює посилання
//         CONSTRAINT fk_approval_request_requester
//           FOREIGN KEY (requester_id) REFERENCES users(id)
//           ON DELETE RESTRICT ON UPDATE CASCADE
//       ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
//     `);

export class ApprovalRequest1796463986578 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS approval_requests(
            id INTEGER UNSIGNED NOT NULL AUTO_INCREMENT,
            action_type VARCHAR(64) NOT NULL,
            target_type VARCHAR(32) NOT NULL,
            target_id INTEGER UNSIGNED NOT NULL,
            requester_id INTEGER UNSIGNED NOT NULL,
            payload JSON NOT NULL,
            status ENUM('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED')
            NOT NULL DEFAULT 'PENDING',
            required_approvals TINYINT UNSIGNED NOT NULL DEFAULT 2,
            required_rejections TINYINT UNSIGNED NOT NULL DEFAULT 1,
            expires_at DATETIME NULL,
            resolved_at DATETIME NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            INDEX idx_approval_request_status_created (status, created_at),
            INDEX idx_approval_request_target (target_type, target_id),
            INDEX idx_approval_request_requester (requester_id),
            CONSTRAINT fk_approval_requests_requester
            FOREIGN KEY (requester_id) REFERENCES users(id)
            ON DELETE RESTRICT ON UPDATE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS approval_requests`);
  }
}
