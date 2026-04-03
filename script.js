  // Initialize Icons
        lucide.createIcons();

        // State Management
        let currentStep = 1;
        const totalSteps = 6; 
        const DRAFT_KEY = 'fulltech_survey_draft';
        const SAVED_SURVEYS_KEY = 'fulltech_saved_surveys';
        let signaturePad;

        // Elements
        const steps = document.querySelectorAll('.step-content');
        const btnPrev = document.getElementById('btn-prev');
        const btnNext = document.getElementById('btn-next');
        const btnSubmit = document.getElementById('btn-submit');
        const bottomNav = document.getElementById('bottom-nav');
        const progressBar = document.getElementById('progress-bar');
        const progressText = document.getElementById('progress-text');
        const stepIndicator = document.getElementById('step-indicator');

        // Dashboard & Global PDF Elements
        const dashboardBanner = document.getElementById('dashboard-banner');
        const savedCountText = document.getElementById('saved-count-text');
        const successSavedCount = document.getElementById('success-saved-count');

        // Initialize Signature Pad
        const canvas = document.getElementById('signature-pad');
        function resizeCanvas() {
            const ratio =  Math.max(window.devicePixelRatio || 1, 1);
            canvas.width = canvas.offsetWidth * ratio;
            canvas.height = canvas.offsetHeight * ratio;
            canvas.getContext("2d").scale(ratio, ratio);
        }
        window.onresize = resizeCanvas;
        resizeCanvas();
        signaturePad = new SignaturePad(canvas, { penColor: "rgb(17, 24, 39)" });

        document.getElementById('clear-signature').addEventListener('click', () => {
            signaturePad.clear();
        });

        // Form Inputs to track
        const inputs = ['enqueteur', 'date_entretien', 'no_formulaire', 'commune'];
        const radios = ['qa1', 'qa2', 'qa3', 'qa4', 'qb1', 'qb2'];
        const extraFields = [
 'qc1','qc2','qc3','qc4','qc5','qc6',
 'qd1','qd2',
 'qe1','qe2','qe3','qe4'
];

        // --- Logic ---

        function updateDashboardBanner() {
            const savedSurveys = JSON.parse(localStorage.getItem(SAVED_SURVEYS_KEY) || '[]');
            const count = savedSurveys.length;
            
            if (count > 0) {
                dashboardBanner.classList.remove('hidden');
                savedCountText.innerText = `Vous avez ${count} enquête(s) terminée(s) en attente.`;
                successSavedCount.innerText = `${count} enquêtes au total prêtes pour l'export.`;
            } else {
                dashboardBanner.classList.add('hidden');
            }
        }

        function updateUI() {
            // Update steps visibility
            steps.forEach((step, index) => {
                if(index + 1 === currentStep) {
                    step.classList.add('active');
                } else {
                    step.classList.remove('active');
                }
            });

            // Progress bar
            const percent = ((currentStep - 1) / totalSteps) * 100;
            progressBar.style.width = `${percent}%`;
            progressText.innerText = `Progression: ${Math.round(percent)}%`;
            if(currentStep <= totalSteps) stepIndicator.innerText = `Étape ${currentStep}/${totalSteps}`;

            // Buttons
            if (currentStep === 1) {
                btnPrev.classList.add('hidden');
                btnNext.classList.remove('hidden');
                btnSubmit.classList.add('hidden');
                updateDashboardBanner(); // Update banner on first page
            } else if (currentStep > 1 && currentStep < totalSteps) {
                btnPrev.classList.remove('hidden');
                btnNext.classList.remove('hidden');
                btnSubmit.classList.add('hidden');
            } else if (currentStep === totalSteps) {
                btnPrev.classList.remove('hidden');
                btnNext.classList.add('hidden');
                btnSubmit.classList.remove('hidden');
                populateSummary(); // Fill data before showing summary
                resizeCanvas(); // Ensure canvas is ready when unhidden
            } else {
                // Success Step
                bottomNav.classList.add('hidden');
                progressBar.style.width = `100%`;
                progressText.innerText = `Complété 100%`;
                stepIndicator.innerText = `Terminé`;
                updateDashboardBanner(); // Refresh count on success screen
            }
        }

        function validateStep() {
            let isValid = true;
            const currentStepEl = document.getElementById(`step-${currentStep}`);
            
            // Validate standard inputs
            const textInputs = currentStepEl.querySelectorAll('input[type="text"], input[type="date"]');
            textInputs.forEach(input => {
                if (input.hasAttribute('required') && !input.value.trim()) {
                    isValid = false;
                    input.classList.add('border-red-500', 'ring-1', 'ring-red-500');
                } else {
                    input.classList.remove('border-red-500', 'ring-1', 'ring-red-500');
                }
            });

            // Validate Radio groups
            const radioGroups = currentStepEl.querySelectorAll('.form-group[data-required="true"]');
            radioGroups.forEach(group => {
                const radiosInGroup = group.querySelectorAll('input[type="radio"]');
                if(radiosInGroup.length > 0) {
                    const name = radiosInGroup[0].name;
                    const isChecked = document.querySelector(`input[name="${name}"]:checked`);
                    if(!isChecked) {
                        isValid = false;
                        group.querySelector('label').classList.add('text-red-500');
                    } else {
                        group.querySelector('label').classList.remove('text-red-500');
                    }
                }
            });

            // Specific validation for Tire selection
            if(currentStep === 3) {
                const selectedTire = document.getElementById('selected_tire').value;
                if(!selectedTire) {
                    isValid = false;
                    alert("Veuillez sélectionner une préférence de pneu.");
                }
            }

            if(!isValid && currentStep !== 4) alert("Veuillez remplir tous les champs obligatoires (*).");
            return isValid;
        }

        btnNext.addEventListener('click', () => {
            if (validateStep()) {
                currentStep++;
                updateUI();
                window.scrollTo(0, 0);
            }
        });

        btnPrev.addEventListener('click', () => {
            currentStep--;
            updateUI();
            window.scrollTo(0, 0);
        });

        // Tire Visual Selection Logic
        document.querySelectorAll('.tire-card').forEach(card => {
            card.addEventListener('click', function() {
                // Remove selection from all
                document.querySelectorAll('.tire-card').forEach(c => {
                    c.classList.remove('selected', 'border-brand-600');
                    c.querySelector('.check-badge').classList.add('hidden');
                });
                
                // Add to clicked
                this.classList.add('selected', 'border-brand-600');
                this.querySelector('.check-badge').classList.remove('hidden');
                
                // Set hidden input
                document.getElementById('selected_tire').value = this.dataset.value;
                saveDraftData();
            });
        });

        // Summary population
function populateSummary() {
    document.getElementById('res_enqueteur').innerText = document.getElementById('enqueteur').value || '-';
    document.getElementById('res_date').innerText = document.getElementById('date_entretien').value || '-';
    document.getElementById('res_no').innerText = document.getElementById('no_formulaire').value || '-';
    document.getElementById('res_zone').innerText = document.getElementById('commune').value || '-';

    radios.forEach(name => {
        const checked = document.querySelector(`input[name="${name}"]:checked`);
        document.getElementById(`res_${name}`).innerText = checked ? checked.value : '-';
    });

    document.getElementById('res_tire').innerText = document.getElementById('selected_tire').value || '-';

    // ✅ AJOUT NOUVELLES SECTIONS
    extraFields.forEach(name => {
        const el = document.querySelector(`[name="${name}"]`);
        const res = document.getElementById(`res_${name}`);
        if(res) res.innerText = el && el.value ? el.value : '-';
    });
}

        // Local Storage DRAFT Logic
        function saveDraftData() {
            const data = {};
            inputs.forEach(id => { data[id] = document.getElementById(id).value; });
            extraFields.forEach(name => {
                 const el = document.querySelector(`[name="${name}"]`);
                 if(el) data[name] = el.value;
                    });
            radios.forEach(name => {
                const checked = document.querySelector(`input[name="${name}"]:checked`);
                if(checked) data[name] = checked.value;
            });
            data['selected_tire'] = document.getElementById('selected_tire').value;
            localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
        }

        function loadDraftData() {
            const saved = localStorage.getItem(DRAFT_KEY);
            if(saved) {
                const data = JSON.parse(saved);
                inputs.forEach(id => { if(data[id]) document.getElementById(id).value = data[id]; });
                extraFields.forEach(name => {
                    const el = document.querySelector(`[name="${name}"]`);
                     if(el && data[name]) el.value = data[name];
                        });
                radios.forEach(name => {
                    if(data[name]) {
                        const r = document.querySelector(`input[name="${name}"][value="${data[name]}"]`);
                        if(r) r.checked = true;
                    }
                });
                if(data['selected_tire']) {
                    document.getElementById('selected_tire').value = data['selected_tire'];
                    const card = document.querySelector(`.tire-card[data-value="${data['selected_tire']}"]`);
                    if(card) card.click(); // Trigger visual selection
                }
            }
        }

        // Listen to all inputs for auto-save draft
       document.querySelectorAll('input, select, textarea').forEach(el => {
    el.addEventListener('change', saveDraftData);
    el.addEventListener('input', saveDraftData);
});

        // SUBMIT & SAVE TO GLOBAL STORAGE
        btnSubmit.addEventListener('click', () => {
if(currentStep === 5) {
    if(signaturePad.isEmpty()) {
        alert("Signature requise.");
        return false;
    }
}
            
            // Gather final data
            const surveyData = {};
            inputs.forEach(id => { surveyData[id] = document.getElementById(id).value; });
            extraFields.forEach(name => {
                const el = document.querySelector(`[name="${name}"]`);
                surveyData[name] = el ? el.value : '';
                });
            radios.forEach(name => {
                const checked = document.querySelector(`input[name="${name}"]:checked`);
                surveyData[name] = checked ? checked.value : '';
            });
            surveyData['selected_tire'] = document.getElementById('selected_tire').value;
            surveyData['signature_data'] = signaturePad.toDataURL(); 
            surveyData['timestamp'] = new Date().toISOString();

            // Save to Global Array
            let savedSurveys = JSON.parse(localStorage.getItem(SAVED_SURVEYS_KEY) || '[]');
            savedSurveys.push(surveyData);
            localStorage.setItem(SAVED_SURVEYS_KEY, JSON.stringify(savedSurveys));

            // Move to success step & Clear draft
            currentStep = 6;
            updateUI();
            localStorage.removeItem(DRAFT_KEY);
        });

        // ==========================================
        // EXPORT LOGIC
        // ==========================================

        // 1. Export PDF Individuel (Current context only)
        document.getElementById('btn-pdf').addEventListener('click', () => {
            const element = document.getElementById('report-content');
            const opt = {
                margin:       10,
                filename:     `FULLTECH_Enquete_${document.getElementById('no_formulaire').value || 'Wewa'}.pdf`,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };
            
            document.getElementById('clear-signature').style.display = 'none';
            html2pdf().set(opt).from(element).save().then(() => {
                document.getElementById('clear-signature').style.display = 'flex';
            });
        });

        // 2. Export JSON Individuel
        document.getElementById('btn-json').addEventListener('click', () => {
            const data = {};
            inputs.forEach(id => { data[id] = document.getElementById(id).value; });
            radios.forEach(name => {
                const checked = document.querySelector(`input[name="${name}"]:checked`);
                data[name] = checked ? checked.value : '';
            });
            data['selected_tire'] = document.getElementById('selected_tire').value;
            data['signature_data'] = signaturePad.toDataURL();
            
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
            const downloadAnchorNode = document.createElement('a');
            downloadAnchorNode.setAttribute("href", dataStr);
            downloadAnchorNode.setAttribute("download", `Data_${document.getElementById('no_formulaire').value || 'export'}.json`);
            document.body.appendChild(downloadAnchorNode);
            downloadAnchorNode.click();
            downloadAnchorNode.remove();
        });

        // 3. EXPORT GLOBAL PDF (NOUVELLE FONCTIONNALITÉ)
        function downloadGlobalPDF() {
            const savedSurveys = JSON.parse(localStorage.getItem(SAVED_SURVEYS_KEY) || '[]');
            if(savedSurveys.length === 0) {
                alert("Aucune enquête enregistrée dans le registre local.");
                return;
            }

            // Provide user feedback (generating large PDFs can take a second)
            const originalTexts = [];
            document.querySelectorAll('.btn-global-pdf').forEach(btn => {
                originalTexts.push(btn.innerHTML);
                btn.innerHTML = `<i data-lucide="loader" class="w-5 h-5 animate-spin"></i> Génération en cours...`;
                btn.disabled = true;
            });
            lucide.createIcons();

            const container = document.getElementById('global-report-container');
            // IMPORTANT FIX: rendre le container visible pour html2canvas
container.style.display = 'block';
container.style.position = 'relative';
container.style.left = '0';
container.style.top = '0';
container.style.zIndex = '-1'; // reste invisible visuellement

            // Build Cover Page
            let htmlContent = `
                <div style="padding: 60px 40px; text-align: center; display: flex; flex-direction: column; justify-content: center; align-items: center; min-height: 1000px; font-family: sans-serif;">
                    <div style="width: 80px; height: 80px; background-color: #111827; border-radius: 16px; color: white; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: bold; margin-bottom: 30px;">FC</div>
                    <h1 style="font-size: 36px; font-weight: bold; color: #047857; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px;">FULLTECH CONGO</h1>
                    <h2 style="font-size: 28px; color: #111827; margin-bottom: 20px;">Rapport Global Enquêtes Pneus Wewa</h2>
                    <div style="width: 60px; height: 4px; background-color: #10b981; margin-bottom: 40px;"></div>
                    
                    <p style="font-size: 20px; color: #4b5563; margin-bottom: 50px;">Localisation : Kinshasa 2026</p>
                    
                    <div style="padding: 30px; background-color: #ecfdf5; border-radius: 16px; border: 2px solid #d1fae5; width: 80%; max-width: 400px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);">
                        <p style="font-size: 16px; color: #064e3b; text-transform: uppercase; font-weight: bold; margin-bottom: 5px;">Registre Total</p>
                        <p style="font-size: 48px; font-weight: bold; color: #047857; margin: 0;">${savedSurveys.length}</p>
                        <p style="font-size: 16px; color: #064e3b; margin-top: 5px;">Enquêtes consolidées</p>
                    </div>
                    
                    <div style="margin-top: auto; padding-top: 100px;">
                        <p style="font-size: 14px; color: #9ca3af;">Généré automatiquement le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}</p>
                        <p style="font-size: 12px; color: #d1d5db; margin-top: 5px;">Système d'Enquête Terrain FulltechCongo / NACHA</p>
                    </div>
                </div>
                <div style="page-break-before: always;"></div>
            `;

            // Build Individual Survey Pages
            savedSurveys.forEach((survey, idx) => {
                const dateObj = new Date(survey.timestamp);
                const formattedDate = isNaN(dateObj.getTime()) ? '-' : dateObj.toLocaleString('fr-FR');

                htmlContent += `
                    <div style="padding: 40px; font-family: sans-serif;">
                        <!-- Header -->
                        <div style="border-bottom: 2px solid #e5e7eb; padding-bottom: 15px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: flex-end;">
                            <div>
                                <h3 style="font-size: 24px; font-weight: bold; color: #111827; margin: 0;">Enquête N° ${idx + 1}</h3>
                                <p style="font-size: 14px; color: #6b7280; margin: 5px 0 0 0;">Identifiant formulaire : <span style="font-weight: bold; color: #374151;">${survey.no_formulaire || 'Non spécifié'}</span></p>
                            </div>
                            <div style="text-align: right;">
                                <p style="font-size: 12px; color: #9ca3af; margin: 0;">Date d'enregistrement</p>
                                <p style="font-size: 14px; font-weight: bold; color: #374151; margin: 0;">${formattedDate}</p>
                            </div>
                        </div>
                        
                        <!-- Méta-données -->
                        <div style="background-color: #f9fafb; padding: 20px; border-radius: 12px; margin-bottom: 25px; border: 1px solid #f3f4f6;">
                            <h4 style="font-size: 12px; font-weight: bold; color: #9ca3af; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px;">Informations Générales</h4>
                            <table style="width: 100%; font-size: 15px; border-collapse: collapse;">
                                <tr>
                                    <td style="color: #6b7280; padding: 8px 0; width: 20%;">Enquêteur :</td><td style="font-weight: 600; color: #111827; width: 30%;">${survey.enqueteur || '-'}</td>
                                    <td style="color: #6b7280; padding: 8px 0; width: 20%;">Date Entretien :</td><td style="font-weight: 600; color: #111827; width: 30%;">${survey.date_entretien || '-'}</td>
                                </tr>
                                <tr>
                                    <td style="color: #6b7280; padding: 8px 0;">Zone/Commune :</td><td style="font-weight: 600; color: #111827;" colspan="3">${survey.commune || '-'}</td>
                                </tr>
                            </table>
                        </div>

                        <!-- Section A : Profil -->
                        <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 25px; border: 1px solid #e5e7eb;">
                            <h4 style="font-size: 12px; font-weight: bold; color: #047857; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px;">Section A — Profil du répondant</h4>
                            <table style="width: 100%; font-size: 15px; border-collapse: collapse;">
                                <tr><td style="color: #6b7280; padding: 10px 0; border-bottom: 1px solid #f3f4f6;">Sexe :</td><td style="font-weight: 600; color: #111827; text-align: right; border-bottom: 1px solid #f3f4f6;">${survey.qa1 || '-'}</td></tr>
                                <tr><td style="color: #6b7280; padding: 10px 0; border-bottom: 1px solid #f3f4f6;">Tranche d'âge :</td><td style="font-weight: 600; color: #111827; text-align: right; border-bottom: 1px solid #f3f4f6;">${survey.qa2 || '-'}</td></tr>
                                <tr><td style="color: #6b7280; padding: 10px 0; border-bottom: 1px solid #f3f4f6;">Expérience Wewa :</td><td style="font-weight: 600; color: #111827; text-align: right; border-bottom: 1px solid #f3f4f6;">${survey.qa3 || '-'}</td></tr>
                                <tr><td style="color: #6b7280; padding: 10px 0;">Kilométrage journalier :</td><td style="font-weight: 600; color: #111827; text-align: right;">${survey.qa4 || '-'}</td></tr>
                            </table>
                        </div>

                        <!-- Section B : Moto & Pneus -->
                        <div style="background-color: #ffffff; padding: 20px; border-radius: 12px; margin-bottom: 30px; border: 1px solid #e5e7eb;">
                            <h4 style="font-size: 12px; font-weight: bold; color: #047857; margin-bottom: 15px; text-transform: uppercase; letter-spacing: 1px;">Section B — Moto & Pneus</h4>
                            <table style="width: 100%; font-size: 15px; border-collapse: collapse;">
                                <tr><td style="color: #6b7280; padding: 10px 0; border-bottom: 1px solid #f3f4f6;">Type de moto :</td><td style="font-weight: 600; color: #111827; text-align: right; border-bottom: 1px solid #f3f4f6;">${survey.qb1 || '-'}</td></tr>
                                <tr><td style="color: #6b7280; padding: 10px 0; border-bottom: 1px solid #f3f4f6;">Année d'acquisition :</td><td style="font-weight: 600; color: #111827; text-align: right; border-bottom: 1px solid #f3f4f6;">${survey.qb2 || '-'}</td></tr>
                                <tr><td style="color: #6b7280; padding: 10px 0;">Profil de pneu préféré :</td><td style="font-weight: 700; color: #059669; text-align: right;">${survey.selected_tire || '-'}</td></tr>
                            </table>
                        </div>

                        <!-- Signature -->
                        <div style="margin-top: 30px;">
                            <h4 style="font-size: 12px; font-weight: bold; color: #9ca3af; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 1px;">Signature de l'enquêteur</h4>
                            <div style="background-color: #f9fafb; border: 2px dashed #d1d5db; border-radius: 12px; padding: 15px; width: 100%; height: 120px; display: flex; align-items: center; justify-content: center;">
                                ${survey.signature_data ? `<img src="${survey.signature_data}" style="max-height: 100%; max-width: 100%; object-fit: contain;"/>` : '<span style="color: #9ca3af; font-style: italic;">Non signée</span>'}
                            </div>
                        </div>
                    </div>
                `;

                // Add page break except for the last item
                if (idx < savedSurveys.length - 1) {
                    htmlContent += `<div style="page-break-before: always;"></div>`;
                }
            });

            container.innerHTML = htmlContent;

            const opt = {
                margin:       [10, 0, 10, 0], // top, left, bottom, right
                filename:     `FULLTECH_Rapport_Global_${new Date().toISOString().split('T')[0]}.pdf`,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            setTimeout(() => {
    html2pdf().set(opt).from(container).save().then(() => {
        container.style.display = 'none';
        container.innerHTML = '';

        document.querySelectorAll('.btn-global-pdf').forEach((btn, idx) => {
            btn.innerHTML = originalTexts[idx];
            btn.disabled = false;
        });
        lucide.createIcons();
    });
}, 300);
        }

        // Attach event listeners to all Global PDF buttons
        document.querySelectorAll('.btn-global-pdf').forEach(btn => {
            btn.addEventListener('click', downloadGlobalPDF);
        });

        // New Survey Reset
        document.getElementById('btn-new').addEventListener('click', () => {
            document.getElementById('surveyForm').reset();
            signaturePad.clear();
            document.querySelectorAll('.tire-card').forEach(c => {
                c.classList.remove('selected', 'border-brand-600');
                c.querySelector('.check-badge').classList.add('hidden');
            });
            localStorage.removeItem(DRAFT_KEY);
            currentStep = 1;
            bottomNav.classList.remove('hidden');
            updateUI();
        });

        document.getElementById('btn-clear-storage').addEventListener('click', () => {
    
    const confirmDelete = confirm("⚠️ Attention !\n\nVoulez-vous vraiment supprimer toutes les enquêtes enregistrées ?\nCette action est irréversible.");

    if (!confirmDelete) return;

    // Supprimer les données
    localStorage.removeItem(SAVED_SURVEYS_KEY);
    localStorage.removeItem(DRAFT_KEY);

    // Feedback utilisateur
    alert("✅ Registre vidé avec succès.");

    // Mise à jour UI
    updateDashboardBanner();

});
        // Init
        loadDraftData();
        updateUI(); // Also updates the dashboard banner
 
 