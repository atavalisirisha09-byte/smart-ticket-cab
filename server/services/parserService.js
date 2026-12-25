/**
 * Parses raw OCR/PDF ticket text into structured fields using flexible regex rules.
 * Users can review and edit all extracted values in the UI before booking.
 */

const cleanValue = (value = '') =>
  value
    .replace(/^[\s:\-|]+/, '')
    .replace(/[\s,|]+$/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

const matchFirst = (text, patterns) => {
  for (const regex of patterns) {
    const match = text.match(regex);
    if (match && match[1]) {
      const value = cleanValue(match[1]);
      if (value.length >= 2) return value;
    }
  }
  return '';
};

const detectTransportType = (text) => {
  const lower = text.toLowerCase();
  if (/\b(train|irctc|rail|railway|coach|berth|express|sf exp|locomotive|pnr)\b/.test(lower)) {
    return 'train';
  }
  if (/\b(bus|redbus|abhibus|ksrtc|msrtc|tsrtc|apsrtc|sleeper|volvo|travels|boarding point)\b/.test(lower)) {
    return 'bus';
  }
  return 'unknown';
};

const parseTicketText = (rawText = '') => {
  const text = rawText.replace(/\r/g, '');

  const transportType = detectTransportType(text);

  const passengerName = matchFirst(text, [
    /(?:passenger(?:\s*name)?|pax\s*name|traveller(?:\s*name)?|traveler(?:\s*name)?|name(?:\s*of\s*passenger)?)\s*[:\-]\s*([A-Za-z][A-Za-z\s.]{2,40})/i,
    /\b(?:Mr\.?|Mrs\.?|Ms\.?)\s+([A-Za-z][A-Za-z\s]{2,35})/i,
  ]);

  const pnrNumber = matchFirst(text, [
    /(?:pnr(?:\s*no\.?|\s*number)?|booking\s*id|ticket\s*(?:no\.?|number|id))\s*[:\-#]?\s*([A-Z0-9]{6,18})/i,
  ]);

  const source = matchFirst(text, [
    /(?:from|origin|source|boarding\s*(?:from|station|city)|depart(?:ing)?\s*from)\s*[:\-]\s*([A-Za-z][A-Za-z\s,().-]{2,45})/i,
  ]);

  const destination = matchFirst(text, [
    /(?:to|destination|arrival\s*(?:at|station|city)|dropping\s*(?:at|point|city))\s*[:\-]\s*([A-Za-z][A-Za-z\s,().-]{2,45})/i,
    /(?:from)\s+[A-Za-z\s]{2,30}\s+(?:to|->|→)\s+([A-Za-z][A-Za-z\s().-]{2,35})/i,
  ]);

  const departureDate = matchFirst(text, [
    /(?:date\s*of\s*journey|journey\s*date|travel\s*date|departure\s*date|boarding\s*date|date)\s*[:\-]\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4}|\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2})/i,
    /\b(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})\b/,
    /\b(\d{4}-\d{2}-\d{2})\b/,
    /\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b/i,
  ]);

  const departureTime = matchFirst(text, [
    /(?:departure\s*time|dep\.?\s*time|boarding\s*time|time\s*of\s*departure|reporting\s*time|departure|time)\s*[:\-]\s*(\d{1,2}:\d{2}(?:\s*(?:AM|PM|hrs))?)/i,
    /\b((?:0?[1-9]|1[0-2]):[0-5]\d\s*(?:AM|PM))\b/i,
    /\b([01]?\d|2[0-3]):[0-5]\d(?:\s*hrs)?\b/i,
  ]);

  const seatNumber = matchFirst(text, [
    /(?:seat(?:\s*no\.?|\s*number)?|berth(?:\s*no\.?)?)\s*[:\-]\s*([A-Z0-9\/\-]{1,12})/i,
  ]);

  return {
    transportType,
    passengerName: passengerName.split('\n')[0].trim(),
    pnrNumber: pnrNumber.split('\n')[0].trim(),
    source: source.split('\n')[0].trim(),
    destination: destination.split('\n')[0].trim(),
    departureDate: departureDate.trim(),
    departureTime: departureTime.trim(),
    seatNumber: seatNumber.trim(),
  };
};

module.exports = { parseTicketText };