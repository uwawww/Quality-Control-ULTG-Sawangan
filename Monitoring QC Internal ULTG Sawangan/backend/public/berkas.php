<?php
/**
 * API penyimpanan & pengunduhan berkas QC (100% lossless, maksimal 5 MB).
 * File disimpan terkompresi lossless (gzip level 9) di backend/data/uploads/
 * tanpa mengubah isi maupun kualitas sedikit pun (diverifikasi SHA-256).
 *
 *   POST ?action=upload                -> unggah berkas (multipart field "file", maks. 5 MB)
 *   GET  ?action=view&id=<id>          -> tampilkan pratinjau gambar kualitas asli
 *   GET  ?action=download&id=<id>      -> unduh berkas asli bit-for-bit (0% perubahan kualitas)
 *   GET  ?action=download_zip&id=<id>  -> unduh 1 berkas dalam arsip ZIP terkompresi lossless
 *   GET  ?action=zip_job&job_id=<id>   -> unduh semua dokumen & foto 1 item dalam 1 ZIP lossless (Pengawas)
 */
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
const UPLOADS_DIR = DATA_DIR . '/uploads';

$action = (string) ($_GET['action'] ?? '');

function ensure_uploads_dir(): void
{
    if (!is_dir(UPLOADS_DIR) && !mkdir(UPLOADS_DIR, 0775, true) && !is_dir(UPLOADS_DIR)) {
        json_out(['ok' => false, 'message' => 'Folder penyimpanan berkas tidak dapat dibuat.'], 500);
    }
}

function safe_filename(string $name, string $fallback = 'berkas'): string
{
    $name = basename(str_replace('\\', '/', $name));
    $name = preg_replace('/[\r\n\0\/\\\\<>:"|?*]+/', '_', $name) ?? '';
    $name = trim($name, " .");
    return $name !== '' ? $name : $fallback;
}

function send_attachment_headers(string $filename, string $mime, int $length, bool $inline = false): void
{
    $safe = safe_filename($filename);
    $ascii = preg_replace('/[^\x20-\x7E]/', '_', $safe) ?? 'berkas';
    $ascii = str_replace(['"', '\\'], '_', $ascii);
    $disp = $inline ? 'inline' : 'attachment';

    header('Content-Type: ' . $mime);
    header('Content-Length: ' . $length);
    header('Content-Disposition: ' . $disp . '; filename="' . $ascii . '"; filename*=UTF-8\'\'' . rawurlencode($safe));
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: private, max-age=3600');
}

function load_berkas(PDO $pdo, string $id): array
{
    if (!preg_match('/^[a-f0-9]{32}$/', $id)) {
        json_out(['ok' => false, 'message' => 'ID berkas tidak valid.'], 400);
    }
    $st = $pdo->prepare('SELECT * FROM berkas WHERE id = ?');
    $st->execute([$id]);
    $row = $st->fetch();
    if (!$row) {
        json_out(['ok' => false, 'message' => 'Berkas tidak ditemukan.'], 404);
    }
    $path = UPLOADS_DIR . '/' . $id . '.gz';
    if (!is_file($path)) {
        json_out(['ok' => false, 'message' => 'File fisik tidak ditemukan di server.'], 404);
    }
    $compressed = file_get_contents($path);
    if ($compressed === false) {
        json_out(['ok' => false, 'message' => 'Gagal membaca berkas dari server.'], 500);
    }
    $raw = gzdecode($compressed);
    if ($raw === false) {
        json_out(['ok' => false, 'message' => 'Gagal mendekompresi berkas.'], 500);
    }
    if (!empty($row['sha256']) && !hash_equals((string) $row['sha256'], hash('sha256', $raw))) {
        json_out(['ok' => false, 'message' => 'Integritas berkas tidak cocok (korup).'], 500);
    }
    return ['row' => $row, 'raw' => $raw];
}

function detect_mime(string $tmpPath, string $clientType): string
{
    if (function_exists('finfo_open')) {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        if ($finfo !== false) {
            $detected = finfo_file($finfo, $tmpPath);
            finfo_close($finfo);
            if (is_string($detected) && $detected !== '') {
                return $detected;
            }
        }
    }
    $clean = trim($clientType);
    return $clean !== '' ? $clean : 'application/octet-stream';
}

function decode_data_url(string $url): ?string
{
    if (!str_starts_with($url, 'data:')) {
        return null;
    }
    $comma = strpos($url, ',');
    if ($comma === false) {
        return null;
    }
    $meta = substr($url, 5, $comma - 5);
    $payload = substr($url, $comma + 1);
    if (str_contains($meta, ';base64')) {
        $decoded = base64_decode($payload, true);
        return $decoded === false ? null : $decoded;
    }
    return rawurldecode($payload);
}

try {
    $pdo = db_pelaksana();

    if ($action === 'upload') {
        only_method('POST');
        if (!isset($_FILES['file']) || !is_array($_FILES['file'])) {
            json_out(['ok' => false, 'message' => 'Berkas tidak ditemukan pada permintaan unggah.'], 422);
        }
        $f = $_FILES['file'];
        $errCode = (int) ($f['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($errCode === UPLOAD_ERR_INI_SIZE || $errCode === UPLOAD_ERR_FORM_SIZE) {
            json_out([
                'ok' => false,
                'message' => 'Ukuran file melebihi batas maksimal 5 MB. Kompres file maksimal 5 MB tanpa menurunkan kualitas.',
            ], 413);
        }
        if ($errCode !== UPLOAD_ERR_OK) {
            json_out(['ok' => false, 'message' => 'Gagal mengunggah berkas (kode error: ' . $errCode . ').'], 422);
        }

        $tmpPath = (string) ($f['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            json_out(['ok' => false, 'message' => 'Berkas unggahan tidak valid.'], 422);
        }

        $size = (int) filesize($tmpPath);
        if ($size <= 0) {
            json_out(['ok' => false, 'message' => 'Berkas kosong tidak dapat diunggah.'], 422);
        }
        if ($size > MAX_UPLOAD_BYTES) {
            json_out([
                'ok' => false,
                'message' => 'Ukuran file melebihi batas maksimal 5 MB. Kompres file maksimal 5 MB tanpa mengubah kualitas lalu coba unggah kembali.',
            ], 413);
        }

        // Baca byte asli 100% utuh tanpa mengubah resolusi, metadata, ataupun kualitas
        $raw = file_get_contents($tmpPath);
        if ($raw === false) {
            json_out(['ok' => false, 'message' => 'Gagal membaca isi berkas.'], 500);
        }

        $sha256 = hash('sha256', $raw);
        $compressed = gzencode($raw, 9);
        if ($compressed === false) {
            json_out(['ok' => false, 'message' => 'Gagal mengompresi berkas secara lossless.'], 500);
        }

        ensure_uploads_dir();
        $id = bin2hex(random_bytes(16));
        $dest = UPLOADS_DIR . '/' . $id . '.gz';
        if (file_put_contents($dest, $compressed, LOCK_EX) === false) {
            json_out(['ok' => false, 'message' => 'Gagal menyimpan berkas di server.'], 500);
        }

        $origName = safe_filename((string) ($f['name'] ?? 'berkas'));
        $mime = detect_mime($tmpPath, (string) ($f['type'] ?? ''));
        $compressedSize = strlen($compressed);

        $st = $pdo->prepare(
            'INSERT INTO berkas (id, nama_asli, mime, ukuran_asli, ukuran_kompres, sha256, diunggah_pada)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $st->execute([$id, $origName, $mime, $size, $compressedSize, $sha256, now_iso()]);

        json_out([
            'ok' => true,
            'file' => [
                'id' => $id,
                'name' => $origName,
                'size' => $size,
                'compressedSize' => $compressedSize,
                'mime' => $mime,
                'sha256' => $sha256,
                'url' => '/api/berkas.php?action=view&id=' . $id,
                'downloadUrl' => '/api/berkas.php?action=download&id=' . $id,
                'zipUrl' => '/api/berkas.php?action=download_zip&id=' . $id,
            ],
        ], 201);
    }

    if ($action === 'view') {
        only_method('GET');
        $loaded = load_berkas($pdo, (string) ($_GET['id'] ?? ''));
        $row = $loaded['row'];
        $raw = $loaded['raw'];
        $mime = (string) $row['mime'];
        $safeInline = in_array($mime, [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/gif',
            'image/bmp',
            'image/avif',
        ], true);
        send_attachment_headers((string) $row['nama_asli'], $mime, strlen($raw), $safeInline);
        echo $raw;
        exit;
    }

    if ($action === 'download') {
        only_method('GET');
        $loaded = load_berkas($pdo, (string) ($_GET['id'] ?? ''));
        $row = $loaded['row'];
        $raw = $loaded['raw'];
        send_attachment_headers((string) $row['nama_asli'], (string) $row['mime'], strlen($raw), false);
        echo $raw;
        exit;
    }

    if ($action === 'download_zip') {
        only_method('GET');
        if (!class_exists('ZipArchive')) {
            json_out(['ok' => false, 'message' => 'Ekstensi ZIP PHP tidak aktif.'], 500);
        }
        $loaded = load_berkas($pdo, (string) ($_GET['id'] ?? ''));
        $row = $loaded['row'];
        $raw = $loaded['raw'];
        $origName = safe_filename((string) $row['nama_asli']);

        $tmpZip = tempnam(sys_get_temp_dir(), 'qczip_');
        if ($tmpZip === false) {
            json_out(['ok' => false, 'message' => 'Gagal membuat arsip ZIP sementara.'], 500);
        }

        $zip = new ZipArchive();
        if ($zip->open($tmpZip, ZipArchive::OVERWRITE | ZipArchive::CREATE) !== true) {
            @unlink($tmpZip);
            json_out(['ok' => false, 'message' => 'Gagal membuka arsip ZIP.'], 500);
        }
        $zip->addFromString($origName, $raw);
        $zip->setCompressionName($origName, ZipArchive::CM_DEFLATE, 9);
        $zip->close();

        $zipBytes = file_get_contents($tmpZip);
        @unlink($tmpZip);
        if ($zipBytes === false) {
            json_out(['ok' => false, 'message' => 'Gagal membaca arsip ZIP.'], 500);
        }

        $baseNoExt = pathinfo($origName, PATHINFO_FILENAME) ?: 'berkas';
        send_attachment_headers($baseNoExt . '.zip', 'application/zip', strlen($zipBytes), false);
        echo $zipBytes;
        exit;
    }

    if ($action === 'zip_job') {
        only_method('GET');
        require_admin();
        if (!class_exists('ZipArchive')) {
            json_out(['ok' => false, 'message' => 'Ekstensi ZIP PHP tidak aktif.'], 500);
        }
        $jobId = trim((string) ($_GET['job_id'] ?? ''));
        if ($jobId === '') {
            json_out(['ok' => false, 'message' => 'ID pekerjaan wajib diisi.'], 422);
        }

        $st = $pdo->prepare('SELECT data_json FROM pekerjaan WHERE id = ?');
        $st->execute([$jobId]);
        $json = $st->fetchColumn();
        if ($json === false) {
            json_out(['ok' => false, 'message' => 'Item pekerjaan tidak ditemukan.'], 404);
        }
        $job = json_decode((string) $json, true);
        if (!is_array($job)) {
            json_out(['ok' => false, 'message' => 'Data pekerjaan tidak valid.'], 500);
        }

        $entries = [];
        $usedPaths = [];
        $pushFile = function (string $folder, string $prefix, ?array $fileInfo) use ($pdo, &$entries, &$usedPaths): void {
            if (!$fileInfo) {
                return;
            }
            $raw = null;
            $origName = safe_filename((string) ($fileInfo['name'] ?? 'berkas'));
            if (!empty($fileInfo['id']) && is_string($fileInfo['id']) && preg_match('/^[a-f0-9]{32}$/', $fileInfo['id'])) {
                $path = UPLOADS_DIR . '/' . $fileInfo['id'] . '.gz';
                if (is_file($path)) {
                    $comp = file_get_contents($path);
                    if ($comp !== false) {
                        $dec = gzdecode($comp);
                        if ($dec !== false) {
                            $raw = $dec;
                        }
                    }
                }
            } elseif (!empty($fileInfo['url']) && is_string($fileInfo['url'])) {
                $raw = decode_data_url($fileInfo['url']);
            }
            if ($raw === null) {
                return;
            }
            $entryName = $folder . '/' . $prefix . '_' . $origName;
            $unique = $entryName;
            $n = 2;
            while (isset($usedPaths[strtolower($unique)])) {
                $ext = pathinfo($origName, PATHINFO_EXTENSION);
                $stem = pathinfo($origName, PATHINFO_FILENAME);
                $unique = $folder . '/' . $prefix . '_' . $stem . '_' . $n . ($ext !== '' ? '.' . $ext : '');
                $n++;
            }
            $usedPaths[strtolower($unique)] = true;
            $entries[] = ['path' => $unique, 'raw' => $raw];
        };

        if (!empty($job['docs']) && is_array($job['docs'])) {
            foreach ($job['docs'] as $idx => $doc) {
                if (is_array($doc) && !empty($doc['file']) && is_array($doc['file'])) {
                    $prefix = str_pad((string) ($idx + 1), 2, '0', STR_PAD_LEFT) . '_' . safe_filename((string) ($doc['name'] ?? 'Dokumen'), 'Dokumen');
                    $pushFile('Dokumen', $prefix, $doc['file']);
                }
            }
        }

        if (!empty($job['photoItems']) && is_array($job['photoItems'])) {
            foreach ($job['photoItems'] as $idx => $pic) {
                if (is_array($pic) && !empty($pic['file']) && is_array($pic['file'])) {
                    $no = $pic['activityNo'] ?? ($idx + 1);
                    $prefix = str_pad((string) $no, 2, '0', STR_PAD_LEFT) . '_' . safe_filename((string) ($pic['title'] ?? 'Foto'), 'Foto');
                    $pushFile('Dokumentasi_Foto', $prefix, $pic['file']);
                }
            }
        }

        if (count($entries) === 0) {
            json_out(['ok' => false, 'message' => 'Belum ada berkas dokumen atau foto yang dapat diunduh pada item ini.'], 404);
        }

        $tmpZip = tempnam(sys_get_temp_dir(), 'qcjob_');
        if ($tmpZip === false) {
            json_out(['ok' => false, 'message' => 'Gagal membuat arsip ZIP sementara.'], 500);
        }
        $zip = new ZipArchive();
        if ($zip->open($tmpZip, ZipArchive::OVERWRITE | ZipArchive::CREATE) !== true) {
            @unlink($tmpZip);
            json_out(['ok' => false, 'message' => 'Gagal membuka arsip ZIP.'], 500);
        }
        foreach ($entries as $e) {
            $zip->addFromString($e['path'], $e['raw']);
            $zip->setCompressionName($e['path'], ZipArchive::CM_DEFLATE, 9);
        }
        $zip->close();

        $zipBytes = file_get_contents($tmpZip);
        @unlink($tmpZip);
        if ($zipBytes === false) {
            json_out(['ok' => false, 'message' => 'Gagal membaca arsip ZIP.'], 500);
        }

        $titleSlug = safe_filename(mb_substr((string) ($job['title'] ?? 'Laporan'), 0, 48), 'Laporan');
        $zipFilename = 'QC_' . safe_filename($jobId) . '_' . $titleSlug . '.zip';
        send_attachment_headers($zipFilename, 'application/zip', strlen($zipBytes), false);
        echo $zipBytes;
        exit;
    }

    json_out(['ok' => false, 'message' => 'Aksi tidak dikenal.'], 404);
} catch (Throwable $e) {
    error_log('[berkas] ' . $e->getMessage());
    json_out(['ok' => false, 'message' => 'Terjadi kesalahan saat memproses berkas.'], 500);
}
