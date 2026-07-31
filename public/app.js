document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const form = document.getElementById('survey-form');
  const stepProfile = document.getElementById('step-profile');
  const stepQuestions = document.getElementById('step-questions');
  const stepContact = document.getElementById('step-contact');
  const stepThankYou = document.getElementById('step-thankyou');
  
  const progressBarContainer = document.getElementById('progress-bar-container');
  const progressFill = document.getElementById('progress-fill');
  const stepIndicator = document.getElementById('step-indicator');
  
  // Inputs
  const inputName = document.getElementById('input-name');
  const inputCompany = document.getElementById('input-company');
  const inputJob = document.getElementById('input-job');
  const inputInterest = document.getElementById('input-interest-level');
  const inputOtherArea = document.getElementById('input-other-area');
  const inputContact = document.getElementById('input-contact');
  
  // Rating Q1
  const ratingBtns = document.querySelectorAll('.rating-btn');
  
  // Radio option "Lainnya" check
  const radioHrAreas = document.getElementsByName('hrArea');
  const otherAreaWrapper = document.getElementById('other-area-input-wrapper');
  
  // Navigation Buttons
  const btnToStep2 = document.getElementById('btn-to-step2');
  const btnBackToStep1 = document.getElementById('btn-back-to-step1');
  const btnToStep3 = document.getElementById('btn-to-step3');
  const btnBackToStep2 = document.getElementById('btn-back-to-step2');
  const btnReload = document.getElementById('btn-reload-survey');

  // Multi-step Navigation Logic
  let currentStep = 1;

  function updateProgress(step) {
    currentStep = step;
    if (step === 1) {
      stepProfile.classList.add('active');
      stepQuestions.classList.remove('active');
      stepContact.classList.remove('active');
      stepThankYou.classList.remove('active');
      progressBarContainer.classList.remove('hidden');
      
      progressFill.style.width = '33%';
      stepIndicator.textContent = 'Langkah 1 dari 3: Profil Responden';
    } else if (step === 2) {
      stepProfile.classList.remove('active');
      stepQuestions.classList.add('active');
      stepContact.classList.remove('active');
      stepThankYou.classList.remove('active');
      progressBarContainer.classList.remove('hidden');
      
      progressFill.style.width = '66%';
      stepIndicator.textContent = 'Langkah 2 dari 3: Preferensi & Kebutuhan';
    } else if (step === 3) {
      stepProfile.classList.remove('active');
      stepQuestions.classList.remove('active');
      stepContact.classList.add('active');
      stepThankYou.classList.remove('active');
      progressBarContainer.classList.remove('hidden');
      
      progressFill.style.width = '100%';
      stepIndicator.textContent = 'Langkah 3 dari 3: Kontak & Konfirmasi';
    } else if (step === 4) {
      stepProfile.classList.remove('active');
      stepQuestions.classList.remove('active');
      stepContact.classList.remove('active');
      stepThankYou.classList.add('active');
      progressBarContainer.classList.add('hidden'); // Sembunyikan progress bar di thank you page
    }
  }

  // STEP 1 Validation & Transition
  btnToStep2.addEventListener('click', () => {
    if (!inputName.value.trim() || !inputCompany.value.trim() || !inputJob.value.trim()) {
      alert('Mohon isi seluruh data profil wajib terlebih dahulu.');
      return;
    }
    updateProgress(2);
  });

  // STEP 2 Back & Next Transition
  btnBackToStep1.addEventListener('click', () => {
    updateProgress(1);
  });

  // Q1 rating interactivity
  ratingBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      ratingBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      inputInterest.value = btn.dataset.val;
    });
  });

  // Q2 conditional "Lainnya" display
  radioHrAreas.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.value === 'Lainnya') {
        otherAreaWrapper.classList.remove('hidden');
        inputOtherArea.setAttribute('required', 'true');
      } else {
        otherAreaWrapper.classList.add('hidden');
        inputOtherArea.removeAttribute('required');
      }
    });
  });

  // Q5 conditional "Pelatihan" display
  const radioNeedsTraining = document.getElementsByName('needsTraining');
  const trainingTypeWrapper = document.getElementById('training-type-wrapper');
  const inputTrainingType = document.getElementById('input-training-type');

  radioNeedsTraining.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.value === 'Ya') {
        trainingTypeWrapper.classList.remove('hidden');
        inputTrainingType.setAttribute('required', 'true');
      } else {
        trainingTypeWrapper.classList.add('hidden');
        inputTrainingType.removeAttribute('required');
        inputTrainingType.value = '';
      }
    });
  });

  // Check Q2-Q4 selected inputs
  function getSelectedRadioValue(name) {
    const radios = document.getElementsByName(name);
    for (let r of radios) {
      if (r.checked) return r.value;
    }
    return '';
  }

  btnToStep3.addEventListener('click', () => {
    const interest = inputInterest.value;
    const hrArea = getSelectedRadioValue('hrArea');
    const eventFormat = getSelectedRadioValue('eventFormat');
    const priceRange = getSelectedRadioValue('priceRange');

    // Validation
    if (!interest) {
      alert('Mohon berikan penilaian tingkat ketertarikan Anda pada Pertanyaan 1.');
      return;
    }
    if (!hrArea) {
      alert('Mohon pilih area HR yang ingin dieksplorasi pada Pertanyaan 2.');
      return;
    }
    if (hrArea === 'Lainnya' && !inputOtherArea.value.trim()) {
      alert('Mohon isi kolom teks area HR lainnya yang Anda pilih.');
      return;
    }
    if (!eventFormat) {
      alert('Mohon pilih format event yang diminati pada Pertanyaan 3.');
      return;
    }
    if (!priceRange) {
      alert('Mohon pilih kisaran harga yang wajar pada Pertanyaan 4.');
      return;
    }

    updateProgress(3);
  });

  // STEP 3 Back Transition
  btnBackToStep2.addEventListener('click', () => {
    updateProgress(2);
  });

  // SUBMIT FORM
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Persiapan data survey
    let selectedHrArea = getSelectedRadioValue('hrArea');
    if (selectedHrArea === 'Lainnya') {
      selectedHrArea = `Lainnya: ${inputOtherArea.value.trim()}`;
    }

    const needsTrainingVal = getSelectedRadioValue('needsTraining');
    const trainingTypeVal = needsTrainingVal === 'Ya' ? inputTrainingType.value.trim() : '';

    const payload = {
      name: inputName.value.trim(),
      company: inputCompany.value.trim(),
      jobTitle: inputJob.value.trim(),
      interestLevel: parseInt(inputInterest.value),
      hrArea: selectedHrArea,
      eventFormat: getSelectedRadioValue('eventFormat'),
      priceRange: getSelectedRadioValue('priceRange'),
      needsTraining: needsTrainingVal,
      trainingType: trainingTypeVal,
      contact: inputContact.value.trim()
    };

    const submitBtn = document.getElementById('btn-submit-form');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengirim...';

    try {
      const response = await fetch('/api/survey', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('Terjadi kesalahan pengiriman survei.');
      }

      // Berhasil disubmit, muat statistik terkini dan perbarui layar
      await loadAndRenderStats();
      updateProgress(4);

    } catch (err) {
      console.error(err);
      alert('Gagal mengirim jawaban. Harap periksa koneksi server Anda.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Kirim Jawaban <i class="fa-solid fa-paper-plane"></i>';
    }
  });

  // RELOAD/RESET SURVEY
  btnReload.addEventListener('click', () => {
    form.reset();
    ratingBtns.forEach(b => b.classList.remove('active'));
    inputInterest.value = '';
    otherAreaWrapper.classList.add('hidden');
    inputOtherArea.removeAttribute('required');
    trainingTypeWrapper.classList.add('hidden');
    inputTrainingType.removeAttribute('required');
    updateProgress(1);
  });

  // Statistics Dashboard rendering logic
  async function loadAndRenderStats() {
    try {
      const res = await fetch('/api/stats');
      if (!res.ok) throw new Error('Gagal memuat statistik.');
      const stats = await res.json();

      // 1. Total voters
      document.getElementById('stats-total-count').textContent = stats.total;

      // 2. Average Interest Level (Rating)
      let sumInterest = 0;
      let countInterest = 0;
      for (let rating in stats.interestLevels) {
        sumInterest += (parseInt(rating) * stats.interestLevels[rating]);
        countInterest += stats.interestLevels[rating];
      }
      const avg = countInterest > 0 ? (sumInterest / countInterest).toFixed(1) : '0.0';
      document.getElementById('stats-avg-interest').textContent = `${avg} / 5.0`;

      // Render star icons for average rating
      const starsContainer = document.getElementById('stats-stars-container');
      starsContainer.innerHTML = '';
      const floatAvg = parseFloat(avg);
      for (let i = 1; i <= 5; i++) {
        const star = document.createElement('i');
        star.className = 'fa-solid fa-star';
        if (i <= Math.round(floatAvg)) {
          star.classList.add('active');
        }
        starsContainer.appendChild(star);
      }

      // Helper to render bars
      function renderCategoryBars(containerId, categoryData, totalVoters) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';

        // Urutkan berdasarkan jumlah vote tertinggi
        const sortedItems = Object.entries(categoryData).sort((a, b) => b[1] - a[1]);

        sortedItems.forEach(([name, votes]) => {
          const percent = totalVoters > 0 ? Math.round((votes / totalVoters) * 100) : 0;
          
          const item = document.createElement('div');
          item.className = 'stats-item';
          item.innerHTML = `
            <div class="stats-item-info">
              <span class="stats-item-name">${name}</span>
              <span class="stats-item-percent">${percent}% (${votes} vote)</span>
            </div>
            <div class="stats-item-track">
              <div class="stats-item-bar" style="width: ${percent}%;"></div>
            </div>
          `;
          container.appendChild(item);
        });
      }

      // 3. Area HR
      renderCategoryBars('stats-hr-areas-list', stats.hrAreas, stats.total);

      // 4. Format Event
      renderCategoryBars('stats-event-formats-list', stats.eventFormats, stats.total);

      // 5. Kisaran Harga
      renderCategoryBars('stats-price-ranges-list', stats.priceRanges, stats.total);

      // 6. Kebutuhan Pelatihan Lanjutan
      renderCategoryBars('stats-needs-training-list', stats.needsTraining, stats.total);

    } catch (err) {
      console.error('Gagal me-render dashboard statistik:', err);
    }
  }
});
