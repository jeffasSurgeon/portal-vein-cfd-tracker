/**
 * Google Apps Script — 自動將每次存檔存入 Google Drive「AI病人整理」資料夾
 * Folder ID: 1R9piD7HEUcVqWa2v2f_40zh46uNovdgD
 *
 * 部署方式：
 * 1. 前往 https://script.google.com/ 新增專案
 * 2. 貼上此檔案內容並儲存
 * 3. 點擊「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *    - 執行身分：我
 *    - 誰可以存取：任何人（或僅限您自己的帳號，視需求調整）
 * 4. 複製產生的 Web App URL (https://script.google.com/macros/s/.../exec)
 * 5. 貼入網站右上角「Drive 同步設定」中即可自動存檔。
 */

const FOLDER_ID = '1R9piD7HEUcVqWa2v2f_40zh46uNovdgD';

function doPost(e) {
  try {
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const data = JSON.parse(e.postData.contents);
    const mrn = String(data.mrn || 'unknown').replace(/[^\w\u4e00-\u9fff-]+/g, '_');
    const date = String(data.measureDate || new Date().toISOString().slice(0, 10));
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const baseName = `${mrn}_${date}_${stamp}`;

    // Save JSON metadata (without duplicating huge base64 inside JSON if PNG is saved separately)
    const jsonBlob = Utilities.newBlob(JSON.stringify(data, null, 2), 'application/json', `${baseName}.json`);
    const jsonFile = folder.createFile(jsonBlob);

    let pngUrl = '';
    if (data.snapshotDataUrl && data.snapshotDataUrl.indexOf('data:image/png;base64,') === 0) {
      const b64 = data.snapshotDataUrl.split(',')[1];
      const pngBytes = Utilities.base64Decode(b64);
      const pngBlob = Utilities.newBlob(pngBytes, 'image/png', `${baseName}_flow.png`);
      const pngFile = folder.createFile(pngBlob);
      pngUrl = pngFile.getUrl();
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, jsonUrl: jsonFile.getUrl(), pngUrl }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, folderId: FOLDER_ID }))
    .setMimeType(ContentService.MimeType.JSON);
}
