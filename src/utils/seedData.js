const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function generateSeedData() {
  const passwordHash = await bcrypt.hash('Demo@1234', 10);
  const now = new Date();
  const iso = (minsAgo = 0) => new Date(now.getTime() - minsAgo * 60000).toISOString();
  const daysFromNow = (days) => new Date(now.getTime() + days * 86400000).toISOString().slice(0, 10);

  const users = [
    {
      id: uuidv4(),
      name: 'Command Administrator (DEMO)',
      email: 'admin@pawrakshak.odisha.gov.in',
      passwordHash,
      role: 'admin',
      ulb: 'Bhubaneswar',
      phone: '9437000101',
      badgeId: 'HUD-OD-ADM-01',
      isDemo: true,
      createdAt: iso(14400)
    },
    {
      id: uuidv4(),
      name: 'BMC Nodal Officer (DEMO)',
      email: 'municipal@pawrakshak.odisha.gov.in',
      passwordHash,
      role: 'municipal_officer',
      ulb: 'Bhubaneswar',
      phone: '9437000102',
      badgeId: 'BMC-NODAL-04',
      isDemo: true,
      createdAt: iso(12000)
    },
    {
      id: uuidv4(),
      name: 'Dr. Subhashree Patnaik (DEMO Vet)',
      email: 'vet@pawrakshak.odisha.gov.in',
      passwordHash,
      role: 'veterinarian',
      ulb: 'Bhubaneswar',
      phone: '9437000103',
      badgeId: 'OVC-OD-2041',
      isDemo: true,
      createdAt: iso(10000)
    },
    {
      id: uuidv4(),
      name: 'Pawsitive Odisha Rescue Lead (DEMO)',
      email: 'ngo@pawrakshak.odisha.gov.in',
      passwordHash,
      role: 'ngo_rescue',
      ulb: 'Bhubaneswar',
      phone: '9437000104',
      badgeId: 'AWBI-OD-118',
      isDemo: true,
      createdAt: iso(8500)
    },
    {
      id: uuidv4(),
      name: 'Satyajit Nayak (DEMO Citizen)',
      email: 'citizen@pawrakshak.odisha.gov.in',
      passwordHash,
      role: 'citizen',
      ulb: 'Bhubaneswar',
      phone: '9861000105',
      badgeId: 'CIT-OD-901',
      isDemo: true,
      createdAt: iso(5000)
    }
  ];

  const wards = [
    { id: uuidv4(), code: 'BMC-W24', ulb: 'Bhubaneswar', wardNumber: 24, name: 'Saheed Nagar & Vani Vihar', lat: 20.2921, lng: 85.8442, estimatedStrays: 1420, sterilized: 1150, vaccinated: 1221, riskScore: 28, riskLevel: 'Low', activeTeams: 2, isDemo: true },
    { id: uuidv4(), code: 'BMC-W27', ulb: 'Bhubaneswar', wardNumber: 27, name: 'Jayadev Vihar & Nayapalli', lat: 20.2994, lng: 85.8168, estimatedStrays: 1580, sterilized: 1185, vaccinated: 1280, riskScore: 36, riskLevel: 'Low', activeTeams: 2, isDemo: true },
    { id: uuidv4(), code: 'BMC-W31', ulb: 'Bhubaneswar', wardNumber: 31, name: 'Khandagiri & Ghatikia', lat: 20.2569, lng: 85.7792, estimatedStrays: 2150, sterilized: 1247, vaccinated: 1333, riskScore: 68, riskLevel: 'Elevated', activeTeams: 2, isDemo: true },
    { id: uuidv4(), code: 'BMC-W18', ulb: 'Bhubaneswar', wardNumber: 18, name: 'Mancheswar & Unit 4', lat: 20.3065, lng: 85.8548, estimatedStrays: 1680, sterilized: 1176, vaccinated: 1243, riskScore: 48, riskLevel: 'Moderate', activeTeams: 1, isDemo: true },
    { id: uuidv4(), code: 'CMC-W16', ulb: 'Cuttack', wardNumber: 16, name: 'Badambadi & Link Road', lat: 20.4538, lng: 85.8871, estimatedStrays: 2480, sterilized: 1165, vaccinated: 1265, riskScore: 84, riskLevel: 'Critical', activeTeams: 3, isDemo: true },
    { id: uuidv4(), code: 'CMC-W22', ulb: 'Cuttack', wardNumber: 22, name: 'Malgodown & Chauliaganj', lat: 20.4622, lng: 85.9012, estimatedStrays: 1920, sterilized: 1037, vaccinated: 1133, riskScore: 73, riskLevel: 'Elevated', activeTeams: 2, isDemo: true },
    { id: uuidv4(), code: 'PURI-W11', ulb: 'Puri', wardNumber: 11, name: 'Grand Road & Temple Corridor', lat: 19.8049, lng: 85.8180, estimatedStrays: 1340, sterilized: 1126, vaccinated: 1193, riskScore: 24, riskLevel: 'Low', activeTeams: 2, isDemo: true },
    { id: uuidv4(), code: 'SMC-W19', ulb: 'Sambalpur', wardNumber: 19, name: 'Dhanupali & Khetrajpur', lat: 21.4669, lng: 83.9812, estimatedStrays: 1380, sterilized: 925, vaccinated: 980, riskScore: 47, riskLevel: 'Moderate', activeTeams: 2, isDemo: true },
    { id: uuidv4(), code: 'RMC-W28', ulb: 'Rourkela', wardNumber: 28, name: 'Sector 19 & Civil Township', lat: 22.2530, lng: 84.8641, estimatedStrays: 1510, sterilized: 1178, vaccinated: 1253, riskScore: 29, riskLevel: 'Low', activeTeams: 2, isDemo: true }
  ];

  const a1 = uuidv4();
  const a2 = uuidv4();
  const a3 = uuidv4();
  const a4 = uuidv4();
  const a5 = uuidv4();
  const a6 = uuidv4();
  const a7 = uuidv4();

  const animals = [
    {
      id: a1,
      tagId: 'OD-BMC-00001',
      name: 'Bholu [DEMO]',
      species: 'Canine',
      breed: 'Indian Pariah',
      gender: 'Male',
      approxAge: '3.5 Years',
      coatColor: 'Golden-Brown',
      ulb: 'Bhubaneswar',
      ward: 'Ward 24 — Saheed Nagar',
      lat: 20.2928,
      lng: 85.8431,
      lastReportedLocation: {
        address: 'Near Saheed Nagar Market Complex, Ward 24, Bhubaneswar',
        lat: 20.2928,
        lng: 85.8431,
        reportedAt: iso(35),
        reportedBy: 'Field Paravet K. Behera [DEMO]',
        source: 'Voluntary Field Sighting'
      },
      photoUrl: 'assets/images/passport-dog-1.jpg',
      abcStatus: 'Sterilized',
      earNotchVerified: true,
      arvStatus: 'Vaccinated',
      arvExpiryDate: daysFromNow(180),
      microchipId: 'IND-OD-900241881',
      riskLevel: 'Low',
      aiVerificationStatus: 'Verified',
      aiConfidence: 96.4,
      vetVerification: {
        verified: true,
        officerName: 'Dr. Subhashree Patnaik',
        ovcBadgeId: 'OVC-OD-2041',
        verifiedAt: iso(7200)
      },
      caretakerNgo: 'Pawsitive Odisha Foundation',
      vetOfficer: 'Dr. Subhashree Patnaik',
      replacedTags: [],
      medicalHistory: [
        { id: uuidv4(), date: '2026-05-12', type: 'Annual ARV Booster', notes: 'Raksharab 1ml IM administered; healthy weight 17.4 kg.', vetName: 'Dr. Subhashree Patnaik', ovcBadgeId: 'OVC-OD-2041', facility: 'BMC ABC Centre, Mancheswar' },
        { id: uuidv4(), date: '2025-11-03', type: 'Deworming & Tick Prophylaxis', notes: 'Oral praziquantel + spot-on tick treatment completed.', vetName: 'Dr. Subhashree Patnaik', ovcBadgeId: 'OVC-OD-2041', facility: 'Ward 24 Mobile Vet Van' },
        { id: uuidv4(), date: '2025-08-14', type: 'ABC Surgery + Primary ARV', notes: 'Neutered, left ear V-notched, QR collar OD-BMC-00001 issued.', vetName: 'Dr. Subhashree Patnaik', ovcBadgeId: 'OVC-OD-2041', facility: 'BMC ABC Centre, Mancheswar' }
      ],
      createdAt: iso(7200),
      isDemo: true
    },
    {
      id: a2,
      tagId: 'OD-BMC-00002',
      name: 'Moti [DEMO]',
      species: 'Canine',
      breed: 'Indian Pariah',
      gender: 'Male',
      approxAge: '2 Years',
      coatColor: 'Tan & White',
      ulb: 'Bhubaneswar',
      ward: 'Ward 27 — Jayadev Vihar',
      lat: 20.2989,
      lng: 85.8224,
      lastReportedLocation: {
        address: 'Jayadev Vihar Square Lane 2, Ward 27, Bhubaneswar',
        lat: 20.2989,
        lng: 85.8224,
        reportedAt: iso(210),
        reportedBy: 'Ward 27 Volunteer [DEMO]',
        source: 'Voluntary Citizen Sighting'
      },
      photoUrl: 'assets/images/hero-community-dog.jpg',
      abcStatus: 'Sterilized',
      earNotchVerified: true,
      arvStatus: 'Vaccinated',
      arvExpiryDate: daysFromNow(14),
      microchipId: 'IND-OD-900218332',
      riskLevel: 'Low',
      aiVerificationStatus: 'Verified',
      aiConfidence: 94.1,
      vetVerification: {
        verified: true,
        officerName: 'Dr. Subhashree Patnaik',
        ovcBadgeId: 'OVC-OD-2041',
        verifiedAt: iso(6400)
      },
      caretakerNgo: 'Pawsitive Odisha Foundation',
      vetOfficer: 'Dr. Subhashree Patnaik',
      replacedTags: [],
      medicalHistory: [
        { id: uuidv4(), date: '2025-12-14', type: 'ARV Primary + ABC', notes: 'Orchidectomy completed; booster due in 14 days.', vetName: 'Dr. Subhashree Patnaik', ovcBadgeId: 'OVC-OD-2041', facility: 'BMC ABC Centre, Mancheswar' }
      ],
      createdAt: iso(6400),
      isDemo: true
    },
    {
      id: a3,
      tagId: 'OD-BMC-00003',
      name: 'Tara [DEMO]',
      species: 'Canine',
      breed: 'Indian Pariah',
      gender: 'Female',
      approxAge: '2.2 Years',
      coatColor: 'Brown',
      ulb: 'Bhubaneswar',
      ward: 'Ward 18 — Unit 4 / Master Canteen',
      lat: 20.2752,
      lng: 85.8398,
      lastReportedLocation: {
        address: 'Unit 4 Market Gate, Ward 18, Bhubaneswar',
        lat: 20.2752,
        lng: 85.8398,
        reportedAt: iso(95),
        reportedBy: 'Citizen App Upload [DEMO]',
        source: 'Voluntary Citizen Sighting'
      },
      photoUrl: 'assets/images/vet-care.jpg',
      abcStatus: 'Pending',
      earNotchVerified: false,
      arvStatus: 'Unvaccinated',
      arvExpiryDate: 'Pending Primary Dose',
      microchipId: 'IND-OD-900305991',
      riskLevel: 'Moderate',
      aiVerificationStatus: 'Pending Review',
      aiConfidence: 82.7,
      vetVerification: {
        verified: false,
        officerName: 'Dr. Subhashree Patnaik',
        ovcBadgeId: 'OVC-OD-2041',
        verifiedAt: iso(4100)
      },
      caretakerNgo: 'BMC Rapid Care Cell',
      vetOfficer: 'Dr. Subhashree Patnaik',
      replacedTags: [],
      medicalHistory: [
        { id: uuidv4(), date: '2026-11-28', type: 'Intake Triage', notes: 'Tagged during Unit 4 survey; scheduled for ARV & ABC OT.', vetName: 'Dr. Subhashree Patnaik', ovcBadgeId: 'OVC-OD-2041', facility: 'Ward 18 Mobile Van' }
      ],
      createdAt: iso(4100),
      isDemo: true
    },
    {
      id: a4,
      tagId: 'OD-CMC-00004',
      name: 'Gauri [DEMO]',
      species: 'Canine',
      breed: 'Indian Pariah',
      gender: 'Female',
      approxAge: '2.5 Years',
      coatColor: 'Fawn & White',
      ulb: 'Cuttack',
      ward: 'Ward 16 — Badambadi',
      lat: 20.4538,
      lng: 85.8871,
      lastReportedLocation: {
        address: 'Badambadi Bus Stand East Gate, Ward 16, Cuttack',
        lat: 20.4538,
        lng: 85.8871,
        reportedAt: iso(140),
        reportedBy: 'Mahanadi Animal Aid [DEMO]',
        source: 'Voluntary Field Sighting'
      },
      photoUrl: 'assets/images/hero-community-dog.jpg',
      abcStatus: 'Sterilized',
      earNotchVerified: true,
      arvStatus: 'Due Soon',
      arvExpiryDate: daysFromNow(9),
      microchipId: 'IND-OD-900389114',
      riskLevel: 'Elevated',
      aiVerificationStatus: 'Verified',
      aiConfidence: 91.5,
      vetVerification: {
        verified: true,
        officerName: 'Dr. Biswajit Mohanty',
        ovcBadgeId: 'OVC-OD-1892',
        verifiedAt: iso(5300)
      },
      caretakerNgo: 'Mahanadi Animal Aid',
      vetOfficer: 'Dr. Biswajit Mohanty',
      replacedTags: [],
      medicalHistory: [
        { id: uuidv4(), date: '2026-07-19', type: 'Minor Paw Laceration Care', notes: 'Antiseptic dressing & 3-day antibiotic course.', vetName: 'Dr. Biswajit Mohanty', ovcBadgeId: 'OVC-OD-1892', facility: 'CMC Veterinary Polyclinic' },
        { id: uuidv4(), date: '2025-12-08', type: 'Primary ARV & ABC', notes: 'Ovariohysterectomy + Raksharab dose; booster due in 9 days.', vetName: 'Dr. Biswajit Mohanty', ovcBadgeId: 'OVC-OD-1892', facility: 'CMC ABC Unit, Pratap Nagari' }
      ],
      createdAt: iso(5300),
      isDemo: true
    },
    {
      id: a5,
      tagId: 'OD-PURI-00005',
      name: 'Kalia [DEMO]',
      species: 'Canine',
      breed: 'Mixed Pariah',
      gender: 'Male',
      approxAge: '4 Years',
      coatColor: 'Black & Tan',
      ulb: 'Puri',
      ward: 'Ward 11 — Grand Road',
      lat: 19.8049,
      lng: 85.8180,
      lastReportedLocation: {
        address: 'Grand Road / Dolamandap Sahi, Ward 11, Puri',
        lat: 19.8049,
        lng: 85.8180,
        reportedAt: iso(320),
        reportedBy: 'Shreekhetra Jeeva Raksha [DEMO]',
        source: 'Voluntary Field Sighting'
      },
      photoUrl: 'assets/images/vet-care.jpg',
      abcStatus: 'Sterilized',
      earNotchVerified: true,
      arvStatus: 'Vaccinated',
      arvExpiryDate: daysFromNow(220),
      microchipId: 'IND-OD-900074520',
      riskLevel: 'Low',
      aiVerificationStatus: 'Verified',
      aiConfidence: 95.8,
      vetVerification: {
        verified: true,
        officerName: 'Dr. Ananya Dash',
        ovcBadgeId: 'OVC-OD-2110',
        verifiedAt: iso(8100)
      },
      caretakerNgo: 'Shreekhetra Jeeva Raksha',
      vetOfficer: 'Dr. Ananya Dash',
      replacedTags: [],
      medicalHistory: [
        { id: uuidv4(), date: '2026-06-05', type: 'Annual ARV Booster', notes: 'Mass immunization camp; calm temperament.', vetName: 'Dr. Ananya Dash', ovcBadgeId: 'OVC-OD-2110', facility: 'Puri Municipal Vet Camp' }
      ],
      createdAt: iso(8100),
      isDemo: true
    },
    {
      id: a6,
      tagId: 'OD-SMC-00006',
      name: 'Shera [DEMO]',
      species: 'Canine',
      breed: 'Indian Pariah',
      gender: 'Male',
      approxAge: '3 Years',
      coatColor: 'Brindle Brown',
      ulb: 'Sambalpur',
      ward: 'Ward 19 — Dhanupali',
      lat: 21.4669,
      lng: 83.9812,
      lastReportedLocation: {
        address: 'Dhanupali Chowk Mandi Road, Ward 19, Sambalpur',
        lat: 21.4669,
        lng: 83.9812,
        reportedAt: iso(410),
        reportedBy: 'Hirakud Animal Shelter [DEMO]',
        source: 'Voluntary Field Sighting'
      },
      photoUrl: 'assets/images/passport-dog-1.jpg',
      abcStatus: 'Sterilized',
      earNotchVerified: true,
      arvStatus: 'Vaccinated',
      arvExpiryDate: daysFromNow(140),
      microchipId: 'IND-OD-900193440',
      riskLevel: 'Low',
      aiVerificationStatus: 'Verified',
      aiConfidence: 93.0,
      vetVerification: {
        verified: true,
        officerName: 'Dr. Manoranjan Sahu',
        ovcBadgeId: 'OVC-OD-1750',
        verifiedAt: iso(6900)
      },
      caretakerNgo: 'Hirakud Animal Shelter',
      vetOfficer: 'Dr. Manoranjan Sahu',
      replacedTags: [],
      medicalHistory: [
        { id: uuidv4(), date: '2026-03-21', type: 'Annual ARV + Deworming', notes: 'Healthy coat; vaccinated on schedule.', vetName: 'Dr. Manoranjan Sahu', ovcBadgeId: 'OVC-OD-1750', facility: 'SMC Veterinary Polyclinic' }
      ],
      createdAt: iso(6900),
      isDemo: true
    },
    {
      id: a7,
      tagId: 'OD-RMC-00007',
      name: 'Chotu [DEMO]',
      species: 'Canine',
      breed: 'Indian Pariah',
      gender: 'Male',
      approxAge: '1.8 Years',
      coatColor: 'Light Cream',
      ulb: 'Rourkela',
      ward: 'Ward 28 — Sector 19',
      lat: 22.2530,
      lng: 84.8641,
      lastReportedLocation: {
        address: 'Sector 19 Market Block B, Ward 28, Rourkela',
        lat: 22.2530,
        lng: 84.8641,
        reportedAt: iso(190),
        reportedBy: 'Steel City NGO Volunteer [DEMO]',
        source: 'Voluntary Field Sighting'
      },
      photoUrl: 'assets/images/rescue-team.jpg',
      abcStatus: 'Pending',
      earNotchVerified: false,
      arvStatus: 'Unknown',
      arvExpiryDate: 'Status Unknown',
      microchipId: 'IND-OD-900512770',
      riskLevel: 'Moderate',
      aiVerificationStatus: 'Flagged',
      aiConfidence: 76.2,
      vetVerification: {
        verified: false,
        officerName: 'Dr. Rajesh Panda',
        ovcBadgeId: 'OVC-OD-2209',
        verifiedAt: iso(3200)
      },
      caretakerNgo: 'Steel City Stray Welfare',
      vetOfficer: 'Dr. Rajesh Panda',
      replacedTags: [],
      medicalHistory: [
        { id: uuidv4(), date: '2026-11-24', type: 'Rescue Intake Examination', notes: 'Mild mange treated; pending ARV and ABC OT.', vetName: 'Dr. Rajesh Panda', ovcBadgeId: 'OVC-OD-2209', facility: 'RMC Sector 19 Clinic' }
      ],
      createdAt: iso(3200),
      isDemo: true
    }
  ];

  const vaccinations = [
    { id: uuidv4(), animalId: a1, tagId: 'OD-BMC-00001', animalName: 'Bholu [DEMO]', ulb: 'Bhubaneswar', vaccineType: 'Raksharab ARV (1ml IM)', batchNumber: 'OD-ARV-884', administeredBy: 'Dr. Subhashree Patnaik', facility: 'BMC ABC Centre, Mancheswar', dateAdministered: '2026-05-12', nextDueDate: animals[0].arvExpiryDate, status: 'Valid', isDemo: true },
    { id: uuidv4(), animalId: a2, tagId: 'OD-BMC-00002', animalName: 'Moti [DEMO]', ulb: 'Bhubaneswar', vaccineType: 'Nobivac Rabies (1ml SC)', batchNumber: 'OD-ARV-871', administeredBy: 'Dr. Subhashree Patnaik', facility: 'Ward 27 Mobile Vet Unit', dateAdministered: '2025-12-14', nextDueDate: animals[1].arvExpiryDate, status: 'Upcoming', isDemo: true },
    { id: uuidv4(), animalId: a4, tagId: 'OD-CMC-00004', animalName: 'Gauri [DEMO]', ulb: 'Cuttack', vaccineType: 'Raksharab ARV + 7-in-1', batchNumber: 'OD-ARV-790', administeredBy: 'Dr. Biswajit Mohanty', facility: 'CMC Pratap Nagari Clinic', dateAdministered: '2025-12-08', nextDueDate: animals[3].arvExpiryDate, status: 'Upcoming', isDemo: true },
    { id: uuidv4(), animalId: a5, tagId: 'OD-PURI-00005', animalName: 'Kalia [DEMO]', ulb: 'Puri', vaccineType: 'Ratha Yatra Mass ARV', batchNumber: 'OD-ARV-902', administeredBy: 'Dr. Ananya Dash', facility: 'Puri Municipal Vet Camp', dateAdministered: '2026-06-05', nextDueDate: animals[4].arvExpiryDate, status: 'Valid', isDemo: true },
    { id: uuidv4(), animalId: a6, tagId: 'OD-SMC-00006', animalName: 'Shera [DEMO]', ulb: 'Sambalpur', vaccineType: 'Raksharab ARV (1ml IM)', batchNumber: 'OD-ARV-855', administeredBy: 'Dr. Manoranjan Sahu', facility: 'SMC Veterinary Polyclinic', dateAdministered: '2026-03-21', nextDueDate: animals[5].arvExpiryDate, status: 'Valid', isDemo: true }
  ];

  const sterilizations = [
    { id: uuidv4(), animalId: a1, tagId: 'OD-BMC-00001', animalName: 'Bholu [DEMO]', ulb: 'Bhubaneswar', procedure: 'Orchidectomy (Neuter)', earNotch: 'Left Ear V-Notch', surgeon: 'Dr. Subhashree Patnaik', center: 'BMC ABC Centre, Mancheswar', surgeryDate: '2025-08-14', releaseDate: '2025-08-18', status: 'Released to Home Territory', isDemo: true },
    { id: uuidv4(), animalId: a2, tagId: 'OD-BMC-00002', animalName: 'Moti [DEMO]', ulb: 'Bhubaneswar', procedure: 'Orchidectomy (Neuter)', earNotch: 'Left Ear V-Notch', surgeon: 'Dr. Subhashree Patnaik', center: 'BMC ABC Centre, Mancheswar', surgeryDate: '2025-12-14', releaseDate: '2025-12-18', status: 'Released to Home Territory', isDemo: true },
    { id: uuidv4(), animalId: a4, tagId: 'OD-CMC-00004', animalName: 'Gauri [DEMO]', ulb: 'Cuttack', procedure: 'Ovariohysterectomy (Spay)', earNotch: 'Left Ear V-Notch', surgeon: 'Dr. Biswajit Mohanty', center: 'CMC ABC Unit, Pratap Nagari', surgeryDate: '2025-10-22', releaseDate: '2025-10-27', status: 'Released to Home Territory', isDemo: true },
    { id: uuidv4(), animalId: a5, tagId: 'OD-PURI-00005', animalName: 'Kalia [DEMO]', ulb: 'Puri', procedure: 'Orchidectomy (Neuter)', earNotch: 'Left Ear V-Notch', surgeon: 'Dr. Ananya Dash', center: 'Puri Municipal ABC Facility', surgeryDate: '2024-11-18', releaseDate: '2024-11-22', status: 'Released to Home Territory', isDemo: true },
    { id: uuidv4(), animalId: a6, tagId: 'OD-SMC-00006', animalName: 'Shera [DEMO]', ulb: 'Sambalpur', procedure: 'Orchidectomy (Neuter)', earNotch: 'Left Ear V-Notch', surgeon: 'Dr. Manoranjan Sahu', center: 'SMC ABC Unit', surgeryDate: '2025-09-12', releaseDate: '2025-09-16', status: 'Released to Home Territory', isDemo: true }
  ];

  const c1 = uuidv4();
  const c2 = uuidv4();
  const c3 = uuidv4();
  const c4 = uuidv4();
  const c5 = uuidv4();

  const complaints = [
    { id: c1, ticketCode: 'CMP-BMC-4101', ulb: 'Bhubaneswar', ward: 'Ward 24 — Saheed Nagar Square', lat: 20.2945, lng: 85.8456, category: 'Injured animal', severity: 'High', status: 'Dispatched', reporterName: 'Madhusmita Sahoo [DEMO]', reporterPhone: '9861044112', tagId: 'OD-BMC-00001', description: 'Community dog limping near Rupali Square service lane; needs vet dressing.', photoUrl: 'assets/images/rescue-team.jpg', createdAt: iso(45), isDemo: true },
    { id: c2, ticketCode: 'CMP-BMC-4102', ulb: 'Bhubaneswar', ward: 'Ward 27 — Nayapalli / IRC Village', lat: 20.2978, lng: 85.8145, category: 'Animal bite', severity: 'Critical', status: 'Vet Observation', reporterName: 'CHC Nayapalli [DEMO]', reporterPhone: '9437112200', tagId: 'UNKN-BMC-09', description: 'Untagged dog involved in minor ankle bite near IRC Village market; 10-day observation initiated.', photoUrl: null, createdAt: iso(110), isDemo: true },
    { id: c3, ticketCode: 'CMP-BMC-4106', ulb: 'Bhubaneswar', ward: 'Ward 18 — Unit 4 Market', lat: 20.2785, lng: 85.8335, category: 'Sick animal', severity: 'Critical', status: 'Open', reporterName: 'Prakash Tripathy [DEMO]', reporterPhone: '9437551100', tagId: 'OD-BMC-00003', description: 'Suspected infectious disease / severe lethargy reported near Unit 4 dispensary.', photoUrl: null, createdAt: iso(30), isDemo: true },
    { id: c4, ticketCode: 'CMP-CMC-4103', ulb: 'Cuttack', ward: 'Ward 16 — Badambadi Bus Bay 4', lat: 20.4549, lng: 85.8884, category: 'Sick animal', severity: 'Critical', status: 'Dispatched', reporterName: 'Satyajit Nayak [DEMO]', reporterPhone: '9861000105', tagId: 'UNKN-CMC-14', description: 'Suspected disease symptoms and disoriented movement reported near bus bay 4.', photoUrl: null, createdAt: iso(75), isDemo: true },
    { id: c5, ticketCode: 'CMP-PURI-4104', ulb: 'Puri', ward: 'Ward 11 — Grand Road', lat: 19.8061, lng: 85.8195, category: 'Stray animal gathering', severity: 'Low', status: 'Resolved', reporterName: 'Ramesh Panda [DEMO]', reporterPhone: '9437888211', tagId: 'OD-PURI-00005', description: 'Pack vaccination requested for community dogs near Dolamandap Sahi.', photoUrl: null, createdAt: iso(480), isDemo: true }
  ];

  const sightings = [
    { id: uuidv4(), tagId: 'OD-BMC-00001', ulb: 'Bhubaneswar', ward: 'Ward 24 — Saheed Nagar', lat: 20.2928, lng: 85.8431, reportedBy: 'Field Paravet K. Behera [DEMO]', aiStatus: 'Verified', aiConfidence: 97.2, detectedFeatures: 'QR Collar Visible • Left Ear V-Notch Present • Healthy Coat', photoUrl: 'assets/images/passport-dog-1.jpg', createdAt: iso(35), isDemo: true },
    { id: uuidv4(), tagId: 'OD-BMC-00003', ulb: 'Bhubaneswar', ward: 'Ward 18 — Unit 4 Market', lat: 20.2752, lng: 85.8398, reportedBy: 'Citizen App Upload [DEMO]', aiStatus: 'Pending Review', aiConfidence: 81.4, detectedFeatures: 'No Ear-Notch Detected • Mild Skin Lesion Suspected', photoUrl: 'assets/images/hero-community-dog.jpg', createdAt: iso(95), isDemo: true },
    { id: uuidv4(), tagId: 'OD-RMC-00007', ulb: 'Rourkela', ward: 'Ward 28 — Sector 19', lat: 22.2530, lng: 84.8641, reportedBy: 'Steel City NGO Volunteer [DEMO]', aiStatus: 'Flagged', aiConfidence: 74.8, detectedFeatures: 'Temporary Band • Needs Permanent ABC & QR Collar', photoUrl: 'assets/images/rescue-team.jpg', createdAt: iso(190), isDemo: true }
  ];

  const riskReports = [
    { id: uuidv4(), ulb: 'Bhubaneswar', zone: 'Khandagiri & Ghatikia (Ward 31)', lat: 20.2569, lng: 85.7792, riskScore: 68, riskLevel: 'Elevated', bites30d: 17, arvCoveragePct: 62, abcCoveragePct: 58, recommendation: 'Deploy 2 mobile ARV vans for 4-day ring vaccination', updatedAt: iso(60), isDemo: true },
    { id: uuidv4(), ulb: 'Bhubaneswar', zone: 'Saheed Nagar Corridor (Ward 24)', lat: 20.2921, lng: 85.8442, riskScore: 28, riskLevel: 'Low', bites30d: 4, arvCoveragePct: 86, abcCoveragePct: 81, recommendation: 'Maintain routine QR audit & seasonal boosters', updatedAt: iso(120), isDemo: true },
    { id: uuidv4(), ulb: 'Cuttack', zone: 'Badambadi Bus Terminal (Ward 16)', lat: 20.4538, lng: 85.8871, riskScore: 84, riskLevel: 'Critical', bites30d: 26, arvCoveragePct: 51, abcCoveragePct: 47, recommendation: 'Immediate rabies isolation sweep + emergency ARV camp', updatedAt: iso(30), isDemo: true },
    { id: uuidv4(), ulb: 'Puri', zone: 'Grand Road Corridor (Ward 11)', lat: 19.8049, lng: 85.8180, riskScore: 24, riskLevel: 'Low', bites30d: 3, arvCoveragePct: 89, abcCoveragePct: 84, recommendation: 'Pre-festival booster check only', updatedAt: iso(240), isDemo: true },
    { id: uuidv4(), ulb: 'Sambalpur', zone: 'Dhanupali Mandi (Ward 19)', lat: 21.4669, lng: 83.9812, riskScore: 47, riskLevel: 'Moderate', bites30d: 8, arvCoveragePct: 71, abcCoveragePct: 67, recommendation: 'Schedule weekend ABC catching drive', updatedAt: iso(300), isDemo: true },
    { id: uuidv4(), ulb: 'Rourkela', zone: 'Sector 19 Market (Ward 28)', lat: 22.2530, lng: 84.8641, riskScore: 29, riskLevel: 'Low', bites30d: 4, arvCoveragePct: 83, abcCoveragePct: 78, recommendation: 'Routine monitoring active', updatedAt: iso(360), isDemo: true }
  ];

  const rescueOperations = [
    { id: uuidv4(), missionCode: 'RES-BMC-901', complaintId: c1, ulb: 'Bhubaneswar', location: 'Saheed Nagar / Rupali Square', lat: 20.2945, lng: 85.8456, baseLat: 20.3055, baseLng: 85.8520, squadName: 'Pawsitive Rescue Van OD-02-PR-11', missionType: 'Trauma & Veterinary Aid', priority: 'High', status: 'En Route', approvalStatus: 'Approved', approvedBy: 'BMC Nodal Officer (DEMO)', etaMinutes: 11, timeline: [{ time: iso(45), event: 'Citizen complaint CMP-BMC-4101 logged' }, { time: iso(30), event: 'Rescue Van OD-02-PR-11 assigned' }, { time: iso(20), event: 'Approved by BMC Nodal Officer' }], updatedAt: iso(15), isDemo: true },
    { id: uuidv4(), missionCode: 'RES-BMC-904', complaintId: c3, ulb: 'Bhubaneswar', location: 'Unit 4 Market / Dispensary', lat: 20.2785, lng: 85.8335, baseLat: 20.2890, baseLng: 85.8290, squadName: 'BMC Rapid Vet Squad 03', missionType: 'Suspected Disease Triage', priority: 'Critical', status: 'Pending Approval', approvalStatus: 'Pending Approval', approvedBy: null, etaMinutes: 9, timeline: [{ time: iso(30), event: 'Complaint CMP-BMC-4106 filed' }, { time: iso(12), event: 'BMC Rapid Vet Squad 03 proposed — awaiting Municipal Officer approval' }], updatedAt: iso(12), isDemo: true },
    { id: uuidv4(), missionCode: 'RES-CMC-902', complaintId: c4, ulb: 'Cuttack', location: 'Badambadi Bus Bay 4', lat: 20.4549, lng: 85.8884, baseLat: 20.4610, baseLng: 85.8820, squadName: 'CMC Zoonotic Isolation Squad 02', missionType: 'Suspected Disease Capture', priority: 'Critical', status: 'On Site', approvalStatus: 'Approved', approvedBy: 'CMC Health Officer (DEMO)', etaMinutes: 0, timeline: [{ time: iso(75), event: 'Complaint CMP-CMC-4103 logged' }, { time: iso(55), event: 'Approved & dispatched CMC Squad 02' }], updatedAt: iso(10), isDemo: true },
    { id: uuidv4(), missionCode: 'RES-PURI-903', complaintId: c5, ulb: 'Puri', location: 'Grand Road / Dolamandap Sahi', lat: 19.8061, lng: 85.8195, baseLat: 19.8090, baseLng: 85.8250, squadName: 'Shreekhetra Mobile Unit 1', missionType: 'ARV Booster Drive', priority: 'Low', status: 'Completed', approvalStatus: 'Approved', approvedBy: 'Puri EO (DEMO)', etaMinutes: 0, timeline: [{ time: iso(480), event: 'Request logged' }, { time: iso(420), event: 'Drive completed' }], updatedAt: iso(420), isDemo: true }
  ];

  const notifications = [
    { id: uuidv4(), level: 'critical', ulb: 'Cuttack', title: 'Critical Zoonotic Alert — Badambadi Ward 16 [DEMO]', message: '26 bite exposures in 30 days & 1 suspected rabies capture active. Ring vaccination recommended.', read: false, createdAt: iso(20), isDemo: true },
    { id: uuidv4(), level: 'warning', ulb: 'Bhubaneswar', title: 'Upcoming ARV Boosters — Ward 27 [DEMO]', message: '2 registered animals have ARV boosters due within 15 days.', read: false, createdAt: iso(90), isDemo: true },
    { id: uuidv4(), level: 'info', ulb: 'Bhubaneswar', title: 'Cold-Chain ARV Batch #OD-ARV-884 Verified [DEMO]', message: '4,860 doses verified at 4.2°C across BMC Mancheswar Polyclinic.', read: true, createdAt: iso(320), isDemo: true }
  ];

  const auditLogs = [
    { id: uuidv4(), timestamp: iso(15), actor: 'Pawsitive Odisha Rescue Lead (DEMO)', role: 'ngo_rescue', action: 'DISPATCH_RESCUE', entity: 'rescueOperations', module: 'Rescue Operations', entityId: rescueOperations[0].id, targetCode: 'RES-BMC-901', status: 'APPROVED', ulb: 'Bhubaneswar', details: 'Van OD-02-PR-11 dispatched to Saheed Nagar Square (CMP-BMC-4101).' },
    { id: uuidv4(), timestamp: iso(35), actor: 'Dr. Subhashree Patnaik (DEMO Vet)', role: 'veterinarian', action: 'VERIFY_AI_SIGHTING', entity: 'sightings', module: 'AI Verification', entityId: sightings[0].id, targetCode: 'OD-BMC-00001', status: 'SUCCESS', ulb: 'Bhubaneswar', details: 'Confirmed QR collar OD-BMC-00001 & V-notch (97.2% AI confidence).' },
    { id: uuidv4(), timestamp: iso(75), actor: 'BMC Nodal Officer (DEMO)', role: 'municipal_officer', action: 'ESCALATE_RISK_ZONE', entity: 'riskReports', module: 'Zoonotic Risk', entityId: riskReports[2].id, targetCode: 'CMC-W16', status: 'LOGGED', ulb: 'Cuttack', details: 'Flagged Badambadi Ward 16 as Critical (Score 84/100).' },
    { id: uuidv4(), timestamp: iso(180), actor: 'Command Administrator (DEMO)', role: 'admin', action: 'SEED_INITIALIZATION', entity: 'system', module: 'System Core', entityId: null, targetCode: 'SYS-INIT', status: 'SUCCESS', ulb: 'Bhubaneswar', details: 'Initialized Odisha ULB QR Passport & surveillance JSON store.' }
  ];

  return {
    users,
    animals,
    vaccinations,
    sterilizations,
    complaints,
    sightings,
    riskReports,
    rescueOperations,
    notifications,
    wards,
    auditLogs
  };
}

module.exports = { generateSeedData };
