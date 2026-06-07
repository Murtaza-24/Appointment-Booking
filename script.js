document.addEventListener('DOMContentLoaded', () => {

    // --- Data ---
    const doctors = [
        { id: 1, name: "Dr. Sarah Jenkins", specialty: "Cardiologist", rating: "4.9", avail: "Available Today" },
        { id: 2, name: "Dr. Michael Chen", specialty: "Dermatologist", rating: "4.8", avail: "Next Available: Tmrw" },
        { id: 3, name: "Dr. Emily Torres", specialty: "Pediatrician", rating: "5.0", avail: "Available Today" },
        { id: 4, name: "Dr. Robert Fox", specialty: "Neurologist", rating: "4.7", avail: "Available Next Week" },
        { id: 5, name: "Dr. Amanda White", specialty: "General Practice", rating: "4.9", avail: "Available Today" },
        { id: 6, name: "Dr. David Kumar", specialty: "Orthopedic", rating: "4.8", avail: "Available Tmrw" }
    ];

    const timeSlots = {
        morning: ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"],
        afternoon: ["12:00 PM", "12:30 PM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM"],
        evening: ["05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM"]
    };

    // --- State ---
    let bookingState = {
        doctorId: null,
        date: null, // YYYY-MM-DD
        time: null,
        patientDetails: null
    };

    let currentDate = new Date(); // For calendar rendering
    let appointments = JSON.parse(localStorage.getItem('careconnect_appointments')) || [];

    // --- DOM Elements ---
    const views = {
        booking: document.getElementById('viewBooking'),
        myApts: document.getElementById('viewMyApts')
    };
    const navBtns = {
        book: document.getElementById('navBook'),
        myApts: document.getElementById('navMyApts')
    };

    // Progress
    const progressFill = document.getElementById('progressFill');
    const currentStepText = document.getElementById('currentStep');
    const steps = document.querySelectorAll('.step-section');

    // Step 1
    const doctorGrid = document.getElementById('doctorGrid');
    const doctorSearch = document.getElementById('doctorSearch');

    // Step 2
    const currentMonthDisplay = document.getElementById('currentMonthDisplay');
    const datesGrid = document.getElementById('datesGrid');
    const prevMonthBtn = document.getElementById('prevMonthBtn');
    const nextMonthBtn = document.getElementById('nextMonthBtn');
    const selectedDoctorNameDate = document.getElementById('selectedDoctorNameDate');

    // Step 3
    const selectedDateDisplay = document.getElementById('selectedDateDisplay');
    const morningSlots = document.getElementById('morningSlots');
    const afternoonSlots = document.getElementById('afternoonSlots');
    const eveningSlots = document.getElementById('eveningSlots');

    // Step 4
    const patientForm = document.getElementById('patientForm');
    const summaryDoc = document.getElementById('summaryDoc');
    const summaryTime = document.getElementById('summaryTime');

    // --- Navigation ---
    const switchView = (viewName) => {
        Object.values(views).forEach(v => v.classList.remove('active'));
        Object.values(navBtns).forEach(b => b.classList.remove('active'));
        
        views[viewName].classList.add('active');
        navBtns[viewName].classList.add('active');

        if (viewName === 'myApts') renderAppointments();
    };

    navBtns.book.addEventListener('click', () => switchView('booking'));
    navBtns.myApts.addEventListener('click', () => switchView('myApts'));

    window.goToStep = (stepNum) => {
        steps.forEach(s => s.classList.remove('active'));
        document.getElementById(`step${stepNum}`).classList.add('active');
        
        // Update Progress (Max 4 steps for math, Step 5 is success)
        if (stepNum <= 4) {
            const percentage = (stepNum / 4) * 100;
            progressFill.style.width = `${percentage}%`;
            currentStepText.textContent = stepNum;
        }

        // Logic triggers per step
        if (stepNum === 2) renderCalendar();
        if (stepNum === 3) renderTimeSlots();
        if (stepNum === 4) updateBookingSummary();
    };

    window.resetFlow = () => {
        bookingState = { doctorId: null, date: null, time: null, patientDetails: null };
        patientForm.reset();
        document.querySelectorAll('.form-group').forEach(fg => fg.classList.remove('invalid'));
        goToStep(1);
    };

    // --- Step 1: Doctors ---
    const renderDoctors = (filterText = '') => {
        doctorGrid.innerHTML = '';
        const lowerFilter = filterText.toLowerCase();
        
        const filtered = doctors.filter(doc => 
            doc.name.toLowerCase().includes(lowerFilter) || 
            doc.specialty.toLowerCase().includes(lowerFilter)
        );

        filtered.forEach(doc => {
            const initials = doc.name.split(' ').map(n => n[0]).join('').substring(0,2);
            const card = document.createElement('div');
            card.className = 'doc-card';
            card.innerHTML = `
                <div class="doc-header">
                    <div class="doc-photo">${initials}</div>
                    <div class="doc-info">
                        <h3 class="doc-name">${doc.name}</h3>
                        <p class="doc-spec">${doc.specialty}</p>
                    </div>
                </div>
                <div class="doc-stats">
                    <span class="doc-rating"><svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> ${doc.rating}</span>
                    <span class="doc-avail">${doc.avail}</span>
                </div>
                <button class="btn-primary btn-block" onclick="selectDoctor(${doc.id})">Book Appointment</button>
            `;
            doctorGrid.appendChild(card);
        });
    };

    window.selectDoctor = (id) => {
        bookingState.doctorId = id;
        const doc = doctors.find(d => d.id === id);
        selectedDoctorNameDate.textContent = `Booking with ${doc.name}`;
        goToStep(2);
    };

    doctorSearch.addEventListener('input', (e) => renderDoctors(e.target.value));

    // --- Step 2: Calendar ---
    const renderCalendar = () => {
        datesGrid.innerHTML = '';
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        currentMonthDisplay.textContent = `${monthNames[month]} ${year}`;

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const today = new Date();
        today.setHours(0,0,0,0);

        // Blank days before 1st
        for (let i = 0; i < firstDay; i++) {
            const emptyBtn = document.createElement('div');
            emptyBtn.className = 'date-btn empty';
            datesGrid.appendChild(emptyBtn);
        }

        // Days of month
        for (let i = 1; i <= daysInMonth; i++) {
            const dateObj = new Date(year, month, i);
            const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            
            const btn = document.createElement('button');
            btn.className = 'date-btn';
            btn.textContent = i;
            
            // Disable past dates
            if (dateObj < today) {
                btn.disabled = true;
            } else {
                btn.onclick = () => selectDate(dateString);
                if (bookingState.date === dateString) {
                    btn.classList.add('active');
                }
            }
            datesGrid.appendChild(btn);
        }
    };

    prevMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn.addEventListener('click', () => {
        currentDate.setMonth(currentDate.getMonth() + 1);
        renderCalendar();
    });

    window.selectDate = (dateStr) => {
        bookingState.date = dateStr;
        
        // Format for display
        const d = new Date(dateStr + "T00:00:00"); // Avoid timezone shift
        const options = { weekday: 'long', month: 'long', day: 'numeric' };
        selectedDateDisplay.textContent = d.toLocaleDateString('en-US', options);
        
        goToStep(3);
    };

    // --- Step 3: Time Slots ---
    const renderTimeSlots = () => {
        const createSlotBtns = (slotsArr, container) => {
            container.innerHTML = '';
            slotsArr.forEach(time => {
                const btn = document.createElement('button');
                btn.className = 'slot-btn';
                btn.textContent = time;
                btn.onclick = () => {
                    bookingState.time = time;
                    goToStep(4);
                };
                container.appendChild(btn);
            });
        };

        createSlotBtns(timeSlots.morning, morningSlots);
        createSlotBtns(timeSlots.afternoon, afternoonSlots);
        createSlotBtns(timeSlots.evening, eveningSlots);
    };

    // --- Step 4: Form & Validation ---
    const updateBookingSummary = () => {
        const doc = doctors.find(d => d.id === bookingState.doctorId);
        const d = new Date(bookingState.date + "T00:00:00");
        const formattedDate = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        
        summaryDoc.textContent = `${doc.name} • ${doc.specialty}`;
        summaryTime.textContent = `${formattedDate} at ${bookingState.time}`;
    };

    patientForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('pName');
        const phone = document.getElementById('pPhone');
        const email = document.getElementById('pEmail');
        const reason = document.getElementById('pReason');
        let isValid = true;

        const validateField = (input, condition) => {
            if (!condition) {
                input.parentElement.classList.add('invalid');
                isValid = false;
            } else {
                input.parentElement.classList.remove('invalid');
            }
        };

        validateField(name, name.value.trim() !== '');
        validateField(phone, phone.value.trim().length >= 10);
        validateField(email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()));
        validateField(reason, reason.value.trim() !== '');

        if (isValid) {
            // Save Appointment
            bookingState.patientDetails = { name: name.value, email: email.value };
            const doc = doctors.find(d => d.id === bookingState.doctorId);
            
            const newApt = {
                id: Date.now(),
                docName: doc.name,
                docSpec: doc.specialty,
                date: bookingState.date,
                time: bookingState.time,
                patientName: name.value
            };
            
            appointments.push(newApt);
            localStorage.setItem('careconnect_appointments', JSON.stringify(appointments));

            // Populate Success Screen
            const d = new Date(bookingState.date + "T00:00:00");
            document.getElementById('confDocName').textContent = doc.name;
            document.getElementById('confDocSpec').textContent = doc.specialty;
            document.getElementById('confDate').textContent = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
            document.getElementById('confTime').textContent = bookingState.time;

            // Hide progress and show step 5
            document.getElementById('progressContainer').style.display = 'none';
            goToStep(5);
        }
    });

    // --- Fake Add to Calendar ---
    window.addToCalendar = () => {
        alert("Appointment added to your device calendar.");
    };

    // --- View: My Appointments ---
    const renderAppointments = () => {
        const list = document.getElementById('appointmentsList');
        const emptyState = document.getElementById('emptyApts');
        
        list.innerHTML = '';

        if (appointments.length === 0) {
            list.style.display = 'none';
            emptyState.style.display = 'block';
        } else {
            list.style.display = 'flex';
            emptyState.style.display = 'none';

            // Sort by date closest
            appointments.sort((a, b) => new Date(a.date) - new Date(b.date));

            appointments.forEach(apt => {
                const d = new Date(apt.date + "T00:00:00");
                const formattedDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                const card = document.createElement('div');
                card.className = 'apt-card';
                card.innerHTML = `
                    <div class="apt-info">
                        <h3>${apt.docName}</h3>
                        <p>${apt.docSpec}</p>
                        <span class="apt-time">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                            ${formattedDate} at ${apt.time}
                        </span>
                    </div>
                    <button class="cancel-btn" onclick="cancelAppointment(${apt.id})">Cancel</button>
                `;
                list.appendChild(card);
            });
        }
    };

    window.cancelAppointment = (id) => {
        if (confirm("Are you sure you want to cancel this appointment?")) {
            appointments = appointments.filter(a => a.id !== id);
            localStorage.setItem('careconnect_appointments', JSON.stringify(appointments));
            renderAppointments();
        }
    };

    // Init
    renderDoctors();
    resetFlow();
});