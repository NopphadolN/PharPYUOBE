const fs = require('fs');
const path = require('path');
const os = require('os');

const isLocal = process.env.NODE_ENV !== 'production';
let browserPromise;

async function launch(fontBase64) {
	if (isLocal) {
		return require('puppeteer').launch({ headless: true });
	}

	const puppeteer = require('puppeteer-core');
	const mod = require('@sparticuz/chromium');
	const chromium = mod.default || mod;

	// ต้องเรียกก่อนเขียนฟอนต์ เพื่อให้แพ็กเกจแตกไฟล์ตั้งค่าฟอนต์ลง /tmp/fonts ก่อน
	const executablePath = await chromium.executablePath();

	// ติดตั้งฟอนต์ไทยให้ Chromium (header/footer ใช้ได้เฉพาะฟอนต์ในระบบ)
	const fontDir = path.join(os.tmpdir(), 'fonts');
	fs.mkdirSync(fontDir, { recursive: true });
	fs.writeFileSync(path.join(fontDir, 'THSarabunNew.ttf'), Buffer.from(fontBase64, 'base64'));

	return puppeteer.launch({ args: chromium.args, executablePath, headless: true });
}

// ใช้ browser ตัวเดียวร่วมกันทั้ง plan และ tqf3
async function getBrowser(fontBase64) {
	if (browserPromise) {
		const browser = await browserPromise.catch(() => null);
		if (browser && browser.connected !== false) return browser;
	}
	browserPromise = launch(fontBase64);
	return browserPromise;
}

module.exports = { getBrowser };
