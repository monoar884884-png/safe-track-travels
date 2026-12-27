<?php
/**
 * Safe Track Travels — 100% READ-ONLY Passenger Sync Bridge
 * ------------------------------------------------------------------
 * Upload ONLY this single file to:  public_html/api/safetrack_passengers.php
 * (Do NOT modify passengers.php, database/, or any original files!)
 *
 * SAFETY GUARANTEES:
 *  - Opens SQLite database strictly in READ-ONLY mode (zero writes possible).
 *  - Executes ONLY SELECT / PRAGMA read queries (never INSERT/UPDATE/DELETE).
 *  - Protected by a secret API key checked with hash_equals (fails closed).
 *  - Never exposes database credentials, file paths, or raw SQL errors.
 *
 * SETUP (2 MINUTES):
 *  1. Replace REPLACE_WITH_YOUR_LONG_RANDOM_SECRET below with a strong secret
 *     (e.g. 32+ random letters/numbers).
 *  2. Put the exact same secret into Safe Track Travels:
 *     Settings -> Secrets -> TASTABIT_API_KEY
 *  3. Put this URL into Safe Track Travels:
 *     Settings -> Secrets -> TASTABIT_API_BASE_URL =
 *     https://acc.tastabit.com/api/safetrack_passengers.php
 *     (or https://staging.tastabit.com/api/safetrack_passengers.php)
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, max-age=0');

// ------------------------------------------------------------------
// 1. SECRET KEY (or set TASTABIT_API_KEY as an env var on hosting)
// ------------------------------------------------------------------
const DEFAULT_PLACEHOLDER = 'REPLACE_WITH_YOUR_LONG_RANDOM_SECRET';
$envKey = getenv('TASTABIT_API_KEY');
$configuredKey = is_string($envKey) && trim($envKey) !== ''
    ? trim($envKey)
    : DEFAULT_PLACEHOLDER;

if ($configuredKey === '' || $configuredKey === DEFAULT_PLACEHOLDER) {
    http_response_code(503);
    echo json_encode([
        'error' => 'API key is not configured yet. Set your secret key inside safetrack_passengers.php.',
    ]);
    exit;
}

// Extract provided key from Authorization: Bearer <key> or x-api-key header
$providedKey = '';
$authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
if (stripos($authHeader, 'Bearer ') === 0) {
    $providedKey = trim(substr($authHeader, 7));
}
if ($providedKey === '' && isset($_SERVER['HTTP_X_API_KEY'])) {
    $providedKey = trim((string) $_SERVER['HTTP_X_API_KEY']);
}

if ($providedKey === '' || !hash_equals($configuredKey, $providedKey)) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

// Only allow GET requests
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

// ------------------------------------------------------------------
// 2. LOCATE SQLITE DATABASE (READ-ONLY)
// ------------------------------------------------------------------
$dbCandidates = [
    __DIR__ . '/../database/exp_smart_account_new.db',
    __DIR__ . '/../../database/exp_smart_account_new.db',
];

$dbPath = null;
foreach ($dbCandidates as $candidate) {
    $real = realpath($candidate);
    if ($real !== false && is_file($real) && is_readable($real)) {
        $dbPath = $real;
        break;
    }
}

if ($dbPath === null) {
    http_response_code(503);
    echo json_encode(['error' => 'Database file not found in expected read-only location.']);
    exit;
}

// ------------------------------------------------------------------
// 3. OPEN STRICTLY READ-ONLY (SQLite3 preferred, PDO fallback)
// ------------------------------------------------------------------
$queryAll = null;
$closeDb = static function (): void {};

try {
    if (class_exists('SQLite3')) {
        $db = new SQLite3($dbPath, SQLITE3_OPEN_READONLY);
        $db->busyTimeout(3000);
        $queryAll = static function (string $sql) use ($db): array {
            $res = $db->query($sql);
            if ($res === false) {
                return [];
            }
            $rows = [];
            while ($row = $res->fetchArray(SQLITE3_ASSOC)) {
                $rows[] = $row;
            }
            $res->finalize();
            return $rows;
        };
        $closeDb = static function () use ($db): void {
            $db->close();
        };
    } elseif (class_exists('PDO')) {
        $pdo = new PDO('sqlite:' . $dbPath, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $pdo->exec('PRAGMA query_only = ON;');
        $queryAll = static function (string $sql) use ($pdo): array {
            $stmt = $pdo->query($sql);
            return $stmt ? $stmt->fetchAll() : [];
        };
        $closeDb = static function () use (&$pdo): void {
            $pdo = null;
        };
    } else {
        http_response_code(503);
        echo json_encode(['error' => 'SQLite PHP extension is not enabled on this host.']);
        exit;
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Could not open database in read-only mode.']);
    exit;
}

// Helper functions
$pick = static function (array $row, array $keys): string {
    foreach ($keys as $k) {
        if (array_key_exists($k, $row) && $row[$k] !== null) {
            $v = trim((string) $row[$k]);
            if ($v !== '') {
                return $v;
            }
        }
    }
    return '';
};

$baseSite = 'https://acc.tastabit.com';
$toHttpsUrl = static function (string $raw) use ($baseSite): string {
    $v = trim($raw);
    if ($v === '' || strpos($v, '..') !== false) {
        return '';
    }
    if (stripos($v, 'https://') === 0) {
        return $v;
    }
    if (stripos($v, 'http://') === 0) {
        return 'https://' . substr($v, 7);
    }
    if (stripos($v, 'javascript:') === 0 || stripos($v, 'data:') === 0) {
        return '';
    }
    $cleanPath = ltrim($v, '/');
    if (stripos($cleanPath, 'uploads/') !== 0 && strpos($cleanPath, '/') === false) {
        $cleanPath = 'uploads/' . $cleanPath;
    }
    return $baseSite . '/' . $cleanPath;
};

$inferStage = static function (array $row) use ($pick): string {
    $explicit = strtolower($pick($row, ['current_stage', 'stage', 'progress_stage', 'deployment_stage']));
    $flightDone = strtolower($pick($row, ['flight_status', 'departure_status', 'is_departed', 'flew']));
    $ticketDone = strtolower($pick($row, ['ticket_status', 'manpower_status', 'bmet_status']));
    $visaDone = strtolower($pick($row, ['visa_status', 'mofa_status', 'stamp_status', 'enjaz_status']));
    $medDone = strtolower($pick($row, ['medical_status', 'gamca_status']));
    $status = strtolower($pick($row, ['process_status', 'status', 'progress']));

    $flightDate = $pick($row, ['departure_date', 'flight_date']);
    $ticketDate = $pick($row, ['ticket_date', 'ticket_issue_date', 'flight_issue_date']);
    $visaDate = $pick($row, ['visa_date', 'mofa_date', 'visa_stamp_date']);
    $medDate = $pick($row, ['medical_date', 'gamca_date']);

    $blob = $explicit . ' ' . $flightDone . ' ' . $status;
    if (
        strpos($blob, 'depart') !== false ||
        strpos($blob, 'flew') !== false ||
        strpos($blob, 'arrived') !== false ||
        $flightDone === '1' ||
        $flightDone === 'yes' ||
        $flightDone === 'done'
    ) {
        return 'departed';
    }

    $blob2 = $explicit . ' ' . $ticketDone . ' ' . $status;
    if (
        strpos($blob2, 'ticket') !== false ||
        strpos($blob2, 'manpower') !== false ||
        strpos($blob2, 'bmet') !== false ||
        strpos($blob2, 'ready_to_fly') !== false ||
        $ticketDone === 'done' ||
        $ticketDone === 'approved' ||
        $ticketDate !== ''
    ) {
        return 'ticket_confirmed';
    }

    $blob3 = $explicit . ' ' . $visaDone . ' ' . $status;
    if (
        strpos($blob3, 'visa') !== false ||
        strpos($blob3, 'mofa') !== false ||
        strpos($blob3, 'stamp') !== false ||
        strpos($blob3, 'embassy') !== false ||
        strpos($blob3, 'enjaz') !== false ||
        $visaDate !== ''
    ) {
        return 'visa_processing';
    }

    $blob4 = $explicit . ' ' . $medDone . ' ' . $status;
    if (
        strpos($blob4, 'medical') !== false ||
        strpos($blob4, 'gamca') !== false ||
        strpos($blob4, 'fit') !== false ||
        $medDone === 'fit' ||
        $medDone === 'cleared' ||
        $medDate !== ''
    ) {
        return 'medical_cleared';
    }

    return 'cv_selected';
};

// ------------------------------------------------------------------
// 4. DISCOVER PASSENGERS TABLE SAFELY (SELECT ONLY)
// ------------------------------------------------------------------
try {
    $tablesRaw = $queryAll("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC");
    $tableNames = array_map(static fn (array $r): string => (string) $r['name'], $tablesRaw);

    $passengerTable = null;
    foreach ($tableNames as $t) {
        if (strtolower($t) === 'passengers') {
            $passengerTable = $t;
            break;
        }
    }
    if ($passengerTable === null) {
        foreach ($tableNames as $t) {
            if (stripos($t, 'passenger') !== false) {
                $passengerTable = $t;
                break;
            }
        }
    }

    // Optional schema inspection mode (?mode=schema — returns ONLY table/column names, zero data)
    if (($_GET['mode'] ?? '') === 'schema') {
        $cols = [];
        if ($passengerTable !== null && preg_match('/^[a-zA-Z0-9_]+$/', $passengerTable)) {
            foreach ($queryAll('PRAGMA table_info("' . $passengerTable . '")') as $c) {
                $cols[] = (string) ($c['name'] ?? '');
            }
        }
        $closeDb();
        echo json_encode([
            'mode' => 'schema',
            'tables' => $tableNames,
            'detectedPassengerTable' => $passengerTable,
            'columns' => $cols,
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($passengerTable === null || !preg_match('/^[a-zA-Z0-9_]+$/', $passengerTable)) {
        $closeDb();
        http_response_code(404);
        echo json_encode([
            'error' => 'Passenger table could not be auto-detected.',
            'availableTables' => $tableNames,
        ]);
        exit;
    }

    $rows = $queryAll('SELECT * FROM "' . $passengerTable . '" LIMIT 500');
    $closeDb();

    $passengers = [];
    foreach ($rows as $rawRow) {
        // Normalize column keys to lowercase
        $row = [];
        foreach ($rawRow as $k => $v) {
            $row[strtolower((string) $k)] = $v;
        }

        // Skip soft-deleted records so Safe Track Travels removes them automatically
        $deletedFlag = strtolower($pick($row, ['is_deleted', 'deleted']));
        $deletedAt = $pick($row, ['deleted_at']);
        $rawStatusLower = strtolower($pick($row, ['status']));
        if (
            $deletedFlag === '1' ||
            $deletedFlag === 'true' ||
            $deletedFlag === 'yes' ||
            $deletedAt !== '' ||
            $rawStatusLower === 'deleted' ||
            $rawStatusLower === 'archived'
        ) {
            continue;
        }

        $extId = $pick($row, ['id', 'passenger_id', 'sl', 'pid']);
        $cvCode = $pick($row, ['cv_code', 'code', 'ref_code', 'file_no', 'serial_no']);
        $name = $pick($row, ['full_name', 'passenger_name', 'name', 'candidate_name']);
        if ($extId === '' && $cvCode === '') {
            continue;
        }

        $country = $pick($row, ['destination_country', 'country', 'destination', 'country_name', 'to_country']);
        $role = $pick($row, ['category', 'role', 'job_title', 'profession', 'trade', 'position', 'job']);
        $stage = $inferStage($row);

        $photoUrl = $toHttpsUrl($pick($row, ['photo_url', 'passport_photo_url', 'passport_photo', 'photo', 'image', 'avatar', 'profile_photo']));
        $fullBodyUrl = $toHttpsUrl($pick($row, ['full_body_photo_url', 'full_body_photo', 'full_photo', 'full_image', 'body_photo']));
        $videoUrl = $toHttpsUrl($pick($row, ['video_url', 'intro_video_url', 'intro_video', 'video']));

        $passengers[] = [
            'id' => $extId !== '' ? $extId : $cvCode,
            'cv_code' => $cvCode !== '' ? $cvCode : ('TB-' . $extId),
            'tracking_code' => $pick($row, ['tracking_code', 'ref_code', 'cv_code', 'file_no', 'serial_no']) ?: ($cvCode !== '' ? $cvCode : ('TB-' . $extId)),
            'name' => $name !== '' ? $name : ('Passenger ' . ($cvCode !== '' ? $cvCode : $extId)),
            'country' => $country !== '' ? $country : 'QA',
            'role' => $role !== '' ? $role : 'Housemaid',
            'passport_no' => $pick($row, ['passport_no', 'passport_number', 'passport']),
            'passport_expiry' => $pick($row, ['passport_expiry_date', 'passport_expiry', 'expiry_date']),
            'age' => $pick($row, ['age']),
            'gender' => $pick($row, ['gender', 'sex']),
            'religion' => $pick($row, ['religion']),
            'marital_status' => $pick($row, ['marital_status']),
            'no_of_kids' => $pick($row, ['no_of_kids', 'children', 'kids']),
            'weight_kg' => $pick($row, ['weight_kg', 'weight']),
            'height_inch' => $pick($row, ['height_inch', 'height']),
            'education' => $pick($row, ['education', 'qualification']),
            'experience_years' => $pick($row, ['experience_years', 'experience']),
            'prior_country' => $pick($row, ['prior_country', 'previous_country']),
            'mobile_no' => $pick($row, ['mobile_no', 'mobile', 'phone', 'contact_no']),
            'home_address' => $pick($row, ['home_address', 'address']),
            'salary_expectation' => $pick($row, ['salary_expectation', 'salary']),
            'contract_period' => $pick($row, ['contract_period', 'contract']),
            'skills' => $pick($row, ['skills', 'capabilities']),
            'languages' => $pick($row, ['languages', 'language']),
            'summary' => $pick($row, ['summary', 'bio', 'description', 'remarks', 'note']),
            'photo_url' => $photoUrl,
            'full_body_photo_url' => $fullBodyUrl,
            'video_url' => $videoUrl,
            'stage' => $stage,
            'cv_selected_date' => $pick($row, ['cv_selected_date', 'selected_date', 'created_at']),
            'medical_date' => $pick($row, ['medical_date', 'gamca_date']),
            'visa_date' => $pick($row, ['visa_date', 'mofa_date', 'visa_stamp_date']),
            'ticket_date' => $pick($row, ['ticket_date', 'ticket_issue_date', 'flight_issue_date']),
            'departure_date' => $pick($row, ['departure_date', 'flight_date']),
            'flight_no' => $pick($row, ['flight_no', 'flight_number']),
            'employer_label' => $pick($row, ['sponsor_name', 'employer_label', 'employer', 'agent_name']),
            'note_en' => $pick($row, ['status_note', 'note', 'remarks']),
            'published' => true,
        ];
    }

    echo json_encode([
        'source' => 'acc.tastabit.com',
        'readOnly' => true,
        'table' => $passengerTable,
        'count' => count($passengers),
        'passengers' => $passengers,
    ], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    $closeDb();
    http_response_code(500);
    echo json_encode(['error' => 'Read-only passenger query failed.']);
    exit;
}
