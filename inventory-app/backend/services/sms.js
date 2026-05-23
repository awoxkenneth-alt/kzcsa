/**
 * SMS service using the Semaphore API (Philippines SMS provider)
 */

const SEMAPHORE_API_URL = 'https://api.semaphore.co/api/v4/messages';

async function sendSMS({ number, message }) {
  const apiKey = process.env.SEMAPHORE_API_KEY;

  if (!apiKey || apiKey === 'YOUR_SEMAPHORE_API_KEY') {
    console.log('\n==================================================');
    console.log(`[SMS ALERT (MOCKED)] to ${number}:`);
    console.log(message);
    console.log('==================================================\n');
    return { success: true, mocked: true };
  }

  // Ensure number is cleaned and valid for PH (+63 or 09)
  let cleanNumber = number.replace(/\D/g, '');
  if (cleanNumber.startsWith('09')) {
    cleanNumber = '63' + cleanNumber.substring(1);
  } else if (cleanNumber.startsWith('9')) {
    cleanNumber = '63' + cleanNumber;
  }

  try {
    const response = await fetch(SEMAPHORE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        apikey: apiKey,
        number: cleanNumber,
        message: message,
        sendername: process.env.SEMAPHORE_SENDER_NAME || undefined
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `HTTP error! Status: ${response.status}`);
    }

    console.log(`SMS Alert sent via Semaphore to ${cleanNumber}. Response:`, data);
    return { success: true, data };
  } catch (error) {
    console.error('Error sending SMS via Semaphore:', error.message);
    return { success: false, error: error.message };
  }
}

module.exports = { sendSMS };
