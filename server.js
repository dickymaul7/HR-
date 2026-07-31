const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Path database responses
const RESPONSES_FILE = path.join(__dirname, 'responses.json');
const CSV_FILE = path.join(__dirname, 'responses.csv');

// Helper to read responses
const readResponses = () => {
  try {
    if (!fs.existsSync(RESPONSES_FILE)) {
      return [];
    }
    const data = fs.readFileSync(RESPONSES_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (error) {
    console.error('Gagal membaca database responses:', error);
    return [];
  }
};

// Memori cache untuk respon (berguna untuk lingkungan serverless read-only seperti Vercel)
let inMemoryResponses = [];
try {
  inMemoryResponses = readResponses();
} catch (e) {
  console.warn('Gagal memuat respon awal ke memori:', e.message);
}

// Helper to escape CSV cell values
const escapeCSV = (val) => {
  if (val === undefined || val === null) return '';
  let str = String(val);
  str = str.replace(/"/g, '""');
  if (str.includes(',') || str.includes('\n') || str.includes('"') || str.includes(';')) {
    str = `"${str}"`;
  }
  return str;
};

// Helper to synchronize JSON database to CSV file
const saveResponsesToCSV = (responses) => {
  try {
    const headers = [
      'Nama Lengkap', 'Perusahaan', 'Jabatan', 
      'Tingkat Ketertarikan (1-5)', 'Area HR AI', 
      'Format Event', 'Kisaran Harga', 'Kebutuhan Pelatihan', 'Jenis Pelatihan', 'Kontak WA/Email', 'Tanggal Submit'
    ];
    
    const lines = [headers.join(',')];
    
    responses.forEach((resp) => {
      const row = [
        resp.name || '',
        resp.company || '',
        resp.jobTitle || '',
        resp.interestLevel || '',
        resp.hrArea || '',
        resp.eventFormat || '',
        resp.priceRange || '',
        resp.needsTraining || '',
        resp.trainingType || '',
        resp.contact || '',
        resp.timestamp || ''
      ];
      lines.push(row.map(escapeCSV).join(','));
    });
    
    fs.writeFileSync(CSV_FILE, lines.join('\n'), 'utf8');
  } catch (error) {
    console.error('Gagal menyimpan ke CSV:', error);
  }
};

// Helper to write responses
const saveResponse = (newResponse) => {
  try {
    inMemoryResponses.push(newResponse);
    
    // Tulis ke disk fisik (akan dilewati secara aman di Vercel read-only filesystem)
    try {
      fs.writeFileSync(RESPONSES_FILE, JSON.stringify(inMemoryResponses, null, 2), 'utf8');
      saveResponsesToCSV(inMemoryResponses); // Sinkronisasi otomatis ke CSV
    } catch (fsError) {
      console.warn('Penyimpanan disk lokal dilewati (lingkungan serverless / read-only):', fsError.message);
    }
    
    return true;
  } catch (error) {
    console.error('Gagal menyimpan respon baru:', error);
    return false;
  }
};

// Helper to calculate statistics
const calculateStats = () => {
  const responses = inMemoryResponses;
  const total = responses.length;

  // Inisialisasi struktur statistik
  const stats = {
    total,
    interestLevels: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    hrAreas: {},
    eventFormats: {
      'Workshop hands-on': 0,
      'Seminar & sharing session': 0,
      'Networking + diskusi panel': 0
    },
    priceRanges: {
      'Gratis': 0,
      '<500rb': 0,
      '500rb-1jt': 0,
      '>1jt': 0
    },
    needsTraining: {
      'Ya': 0,
      'Tidak': 0
    }
  };

  if (total === 0) return stats;

  responses.forEach(r => {
    // 1. Tingkat Ketertarikan (Skala 1-5)
    const rating = parseInt(r.interestLevel);
    if (rating >= 1 && rating <= 5) {
      stats.interestLevels[rating]++;
    }

    // 2. Area HR
    const area = r.hrArea || 'Lainnya';
    stats.hrAreas[area] = (stats.hrAreas[area] || 0) + 1;

    // 3. Format Event
    const format = r.eventFormat;
    if (format in stats.eventFormats) {
      stats.eventFormats[format]++;
    } else if (format) {
      stats.eventFormats[format] = 1;
    }

    // 4. Kisaran Harga
    const price = r.priceRange;
    if (price in stats.priceRanges) {
      stats.priceRanges[price]++;
    } else if (price) {
      stats.priceRanges[price] = 1;
    }

    // 5. Kebutuhan Pelatihan
    const needsTr = r.needsTraining;
    if (needsTr in stats.needsTraining) {
      stats.needsTraining[needsTr]++;
    } else if (needsTr) {
      stats.needsTraining[needsTr] = 1;
    }
  });

  return stats;
};

// Endpoint untuk mengirim data kuesioner baru
app.post('/api/survey', (req, res) => {
  const { name, company, jobTitle, interestLevel, hrArea, eventFormat, priceRange, needsTraining, trainingType, contact } = req.body;

  // Validasi fields wajib
  if (!name || !company || !jobTitle || !interestLevel || !hrArea || !eventFormat || !priceRange || !needsTraining) {
    return res.status(400).json({ error: 'Harap lengkapi semua pertanyaan wajib.' });
  }

  // Jika butuh pelatihan, wajib isi pelatihan apa yang diperlukan
  if (needsTraining === 'Ya' && (!trainingType || !trainingType.trim())) {
    return res.status(400).json({ error: 'Harap sebutkan jenis pelatihan yang Anda perlukan.' });
  }

  const newResponse = {
    name,
    company,
    jobTitle,
    interestLevel: parseInt(interestLevel),
    hrArea,
    eventFormat,
    priceRange,
    needsTraining,
    trainingType: needsTraining === 'Ya' ? trainingType : '',
    contact: contact || '',
    timestamp: new Date().toISOString()
  };

  const success = saveResponse(newResponse);

  if (success) {
    // Kirim data ke Google Sheet Webhook jika terkonfigurasi di env
    const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
    if (webhookUrl) {
      try {
        fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newResponse)
        }).then(r => {
          if (!r.ok) console.error('Gagal mengirim ke Google Sheet Webhook:', r.statusText);
        }).catch(err => {
          console.error('Koneksi Webhook Google Sheet bermasalah:', err.message);
        });
      } catch (webhookErr) {
        console.error('Gagal memicu webhook Google Sheet:', webhookErr.message);
      }
    }

    res.status(201).json({ message: 'Respon Anda berhasil disimpan!', data: newResponse });
  } else {
    res.status(500).json({ error: 'Terjadi kegagalan server saat menyimpan data.' });
  }
});

// Endpoint untuk mengambil data statistik terkini
app.get('/api/stats', (req, res) => {
  const stats = calculateStats();
  res.status(200).json(stats);
});

// Jalankan Server (hanya jika dijalankan langsung, bukan sebagai modul serverless)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server survei berjalan aktif di http://localhost:${PORT}`);
  });
}

module.exports = app;
