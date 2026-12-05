<?php
/**
 * DEMBA SUPER ADMIN — Proxy PHP / Laravel vers D-lices
 * -----------------------------------------------------------------------------
 * À placer dans votre espace Demba Super Admin protégé (ex. /super-admin/api/d-lices.php).
 * Assurez-vous que votre contrôle de session Super Admin PHP est exécuté en haut de ce fichier !
 *
 * Variables d'environnement requises :
 *   DLICES_INTERNAL_URL=http://127.0.0.1:3001
 *   DEMBA_SUPER_ADMIN_BRIDGE_SECRET=<secret_partagé_avec_d-lices>
 */

header('Content-Type: application/json; charset=utf-8');

// TODO : Branchez ici votre garde session Super Admin Demba, par exemple :
// session_start();
// if (empty($_SESSION['is_super_admin'])) {
//   http_response_code(403);
//   echo json_encode(['ok' => false, 'error' => 'Accès réservé à Demba Super Admin']);
//   exit;
// }

$dlicesBase = rtrim(getenv('DLICES_INTERNAL_URL') ?: 'http://127.0.0.1:3001', '/');
$bridgeSecret = getenv('DEMBA_SUPER_ADMIN_BRIDGE_SECRET') ?: '';
$actor = $_SESSION['super_admin_email'] ?? 'Demba Super Admin';

if ($bridgeSecret === '') {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'DEMBA_SUPER_ADMIN_BRIDGE_SECRET non configuré']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] === 'POST' ? 'POST' : 'GET';
$rawBody = $method === 'POST' ? file_get_contents('php://input') : null;

$ch = curl_init($dlicesBase . '/api/editor');
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
curl_setopt($ch, CURLOPT_TIMEOUT, 15);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'X-Demba-Super-Admin-Key: ' . $bridgeSecret,
    'X-Demba-Admin-Actor: ' . $actor,
]);

if ($method === 'POST' && $rawBody !== false) {
    curl_setopt($ch, CURLOPT_POSTFIELDS, $rawBody);
}

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlErr = curl_error($ch);
curl_close($ch);

if ($response === false) {
    http_response_code(502);
    echo json_encode(['ok' => false, 'error' => 'Service D-lices injoignable : ' . $curlErr]);
    exit;
}

http_response_code($httpCode ?: 200);
echo $response;
