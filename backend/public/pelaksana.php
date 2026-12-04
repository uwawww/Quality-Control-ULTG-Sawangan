<?php
/**
 * API pelaksana (database: pelaksana.sqlite)
 *   POST ?action=register  {nip, nama}        -> buat akun pelaksana
 *   POST ?action=login     {nip, nama}        -> login pelaksana (tanpa password), riwayat dicatat
 *   GET  ?action=list                         -> daftar akun (khusus pengawas, header X-Auth-Token)
 *   GET  ?action=history                      -> riwayat login pelaksana (khusus pengawas)
 */
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

$action = (string) ($_GET['action'] ?? '');

function worker_row(array $r): array
{
    return [
        'nip' => $r['nip'],
        'name' => $r['nama'],
        'unit' => $r['unit'],
        'createdAt' => $r['dibuat_pada'],
    ];
}

function log_worker_login(PDO $pdo, string $nip, string $nama, string $status, string $keterangan): void
{
    $st = $pdo->prepare(
        'INSERT INTO riwayat_login (nip, nama, status, keterangan, waktu, ip) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $st->execute([$nip, $nama, $status, $keterangan, now_iso(), client_ip()]);
}

try {
    $pdo = db_pelaksana();

    if ($action === 'register') {
        only_method('POST');
        $in = read_body();
        $nip = strtoupper(trim((string) ($in['nip'] ?? '')));
        $nama = trim((string) ($in['nama'] ?? ''));

        if ($nama === '' || mb_strlen($nama) > 100) {
            json_out(['ok' => false, 'field' => 'name', 'message' => 'Nama lengkap wajib diisi (maks. 100 karakter).'], 422);
        }
        if (!preg_match('/^[A-Z0-9._-]{4,32}$/', $nip)) {
            json_out(['ok' => false, 'field' => 'nip', 'message' => 'NIP 4-32 karakter (huruf, angka, titik, minus).'], 422);
        }

        $st = $pdo->prepare('SELECT 1 FROM akun WHERE nip = ?');
        $st->execute([$nip]);
        if ($st->fetchColumn() !== false) {
            json_out(['ok' => false, 'field' => 'nip', 'message' => 'NIP ini sudah terdaftar. Silakan langsung masuk (Log In).'], 409);
        }

        $now = now_iso();
        $ins = $pdo->prepare('INSERT INTO akun (nip, nama, unit, dibuat_pada) VALUES (?, ?, ?, ?)');
        $ins->execute([$nip, $nama, 'ULTG Sawangan', $now]);

        json_out([
            'ok' => true,
            'worker' => ['nip' => $nip, 'name' => $nama, 'unit' => 'ULTG Sawangan', 'createdAt' => $now],
        ], 201);
    }

    if ($action === 'login') {
        only_method('POST');
        $in = read_body();
        $nip = strtoupper(trim((string) ($in['nip'] ?? '')));
        $nama = trim((string) ($in['nama'] ?? ''));

        if ($nip === '' || $nama === '' || mb_strlen($nip) > 32 || mb_strlen($nama) > 100) {
            json_out(['ok' => false, 'field' => 'user', 'message' => 'Nama dan NIP wajib diisi.'], 422);
        }

        $st = $pdo->prepare('SELECT * FROM akun WHERE nip = ?');
        $st->execute([$nip]);
        $akun = $st->fetch();

        if (!$akun) {
            log_worker_login($pdo, $nip, $nama, 'gagal', 'NIP belum terdaftar');
            json_out([
                'ok' => false,
                'field' => 'user',
                'message' => 'NIP belum terdaftar. Silakan buat akun terlebih dahulu melalui tombol Sign In / Buat Akun Pekerja.',
            ], 404);
        }
        if (mb_strtolower(trim((string) $akun['nama'])) !== mb_strtolower($nama)) {
            log_worker_login($pdo, $nip, $nama, 'gagal', 'Nama tidak sesuai dengan NIP');
            json_out(['ok' => false, 'field' => 'name', 'message' => 'Nama tidak sesuai dengan NIP yang terdaftar.'], 401);
        }

        log_worker_login($pdo, $nip, (string) $akun['nama'], 'berhasil', 'Login pelaksana berhasil');
        json_out(['ok' => true, 'worker' => worker_row($akun)]);
    }

    if ($action === 'list') {
        only_method('GET');
        require_admin();
        $rows = $pdo->query('SELECT * FROM akun ORDER BY nama COLLATE NOCASE')->fetchAll();
        json_out(['ok' => true, 'workers' => array_map('worker_row', $rows)]);
    }

    if ($action === 'history') {
        only_method('GET');
        require_admin();
        $rows = $pdo->query(
            'SELECT id, nip, nama, status, keterangan, waktu FROM riwayat_login ORDER BY id DESC LIMIT 300'
        )->fetchAll();
        json_out(['ok' => true, 'rows' => $rows]);
    }

    json_out(['ok' => false, 'message' => 'Aksi tidak dikenal.'], 404);
} catch (Throwable $e) {
    error_log('[pelaksana] ' . $e->getMessage());
    json_out(['ok' => false, 'message' => 'Terjadi kesalahan pada database pelaksana.'], 500);
}
