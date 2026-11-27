-- ============================================================================
-- STUDYVERSE Migration 005: Complete AKTU 1st-4th Year Unit-Wise Syllabus
-- ============================================================================

DO $$
DECLARE
  b_id UUID;
  s_id UUID;
  sub_id UUID;
BEGIN
  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS103', 'Engineering Mathematics-I', 'Maths-I', 4, 'AKTU', 'Matrices, Differential Calculus-I & II, Multivariable Calculus, and Vector Calculus (AKTU Revised).')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Matrices', ARRAY['Elementary Transformations', 'Rank of Matrix & Echelon Form', 'Normal Form', 'System of Linear Equations', 'Eigenvalues, Eigenvectors & Cayley-Hamilton Theorem'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Differential Calculus-I', ARRAY['Successive Differentiation', 'Leibnitz Theorem', 'Curve Tracing (Cartesian & Polar)', 'Partial Differentiation', 'Euler''s Theorem for Homogeneous Functions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Differential Calculus-II', ARRAY['Taylor''s & Maclaurin''s Series (Two Variables)', 'Maxima & Minima of Functions', 'Lagrange''s Method of Multipliers', 'Jacobians & Error Approximation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Multiple Integration', ARRAY['Double & Triple Integrals', 'Change of Order of Integration', 'Change of Variables', 'Beta & Gamma Functions', 'Dirichlet''s Integral & Volume/Area Applications'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Vector Calculus', ARRAY['Gradient, Divergence & Curl', 'Directional Derivatives', 'Line, Surface & Volume Integrals', 'Green''s Theorem', 'Gauss Divergence & Stokes'' Theorem'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS101', 'Engineering Physics', 'Physics', 4, 'AKTU', 'Quantum Mechanics, Electromagnetic Field Theory, Wave Optics, Fiber Optics, Lasers & Superconductors.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Quantum Mechanics', ARRAY['Planck''s Radiation Law', 'Compton Effect', 'de-Broglie Matter Waves', 'Heisenberg Uncertainty Principle', 'Schrödinger Wave Equations & Particle in 1D Box'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Electromagnetic Field Theory', ARRAY['Equation of Continuity', 'Displacement Current & Maxwell''s Equations', 'Poynting Vector & Theorem', 'EM Wave Propagation in Free Space & Dielectrics', 'Skin Depth'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Wave Optics', ARRAY['Coherent Sources & Interference', 'Newton''s Rings', 'Michelson Interferometer', 'Fraunhofer Diffraction (Single Slit & Grating)', 'Resolving Power'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Fiber Optics & Lasers', ARRAY['Optical Fiber Principle & Acceptance Angle', 'Numerical Aperture & Step/Graded Index Fibers', 'Attenuation & Dispersion', 'Einstein Coefficients', 'Ruby & He-Ne Lasers'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Superconductors & Nano-Materials', ARRAY['Meissner Effect', 'Type-I & Type-II Superconductors', 'BCS Theory Basics', 'Quantum Confinement', 'Synthesis & Applications of Nanomaterials'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS101', 'Programming for Problem Solving', 'C Programming', 3, 'AKTU', 'Algorithmic thinking, C programming fundamentals, functions, pointers, structures & file handling.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Programming & Algorithms', ARRAY['Digital Computer Components', 'Flowcharts & Pseudocode', 'Compilation & Execution', 'Data Types, Variables & Operators', 'Storage Classes & Type Conversion'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Conditional Branching & Loops', ARRAY['if-else & Nested Conditions', 'switch-case Statements', 'for, while & do-while Loops', 'break, continue & Pattern Problems', 'Finding Roots & Series Evaluation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Arrays, Strings & Functions', ARRAY['1D & 2D Arrays', 'Matrix Operations', 'String Library Functions', 'User-Defined Functions & Call by Value/Reference', 'Recursion (Factorial, Fibonacci, Tower of Hanoi)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Searching, Sorting & Structures', ARRAY['Linear & Binary Search', 'Bubble, Selection & Insertion Sort', 'Structures & Unions', 'Array of Structures', 'Enumerated Data Types'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Pointers, Dynamic Memory & File Handling', ARRAY['Pointer Arithmetic', 'Pointers to Arrays & Functions', 'malloc, calloc, realloc & free', 'File Modes (fopen, fclose, fprintf, fscanf)', 'Command Line Arguments & Macros'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BEE101', 'Fundamentals of Electrical Engineering', 'BEE', 3, 'AKTU', 'DC circuits, AC single/three-phase circuits, transformers, electrical machines & installations.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'DC Circuits', ARRAY['Electrical Circuit Elements (R, L, C)', 'Mesh & Nodal Analysis', 'Superposition Theorem', 'Thevenin''s & Norton''s Theorems', 'Maximum Power Transfer Theorem'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'AC Circuits', ARRAY['Sinusoidal Waveforms (RMS & Average)', 'Phasor Representation', 'Series & Parallel RLC Circuits', 'Resonance & Power Factor', 'Three-Phase Star & Delta Connections'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Transformers', ARRAY['Magnetic Materials & B-H Curve', 'Single-Phase Transformer Principle', 'EMF Equation & Equivalent Circuit', 'Losses & Efficiency', 'Auto-Transformer Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Electrical Machines', ARRAY['DC Motor & Generator Construction', 'Torque-Speed Characteristics', 'Three-Phase Induction Motor', 'Single-Phase Induction Motor', 'Synchronous Machine Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Electrical Installations', ARRAY['Switchgear (MCB, MCCB, ELCB)', 'Earthing & Electrical Safety', 'Types of Wires & Cables', 'Batteries & Backup Calculation', 'Energy Consumption Estimation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS104', 'Environment and Ecology', 'EVS', 3, 'AKTU', 'Ecosystems, biodiversity, environmental pollution, climate policy & sustainable engineering.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Environment & Ecosystem', ARRAY['Components of Environment', 'Structure & Function of Ecosystem', 'Food Chains, Webs & Ecological Pyramids', 'Biogeochemical Cycles', 'EIA Overview'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Natural Resources', ARRAY['Forest, Water & Mineral Resources', 'Renewable vs Non-Renewable Energy', 'Solar, Wind & Hydro Power', 'Land Degradation & Soil Conservation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Biodiversity & Conservation', ARRAY['Genetic, Species & Ecosystem Diversity', 'Hotspots of Biodiversity', 'Endangered Species', 'In-Situ & Ex-Situ Conservation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Environmental Pollution', ARRAY['Air, Water, Soil & Noise Pollution', 'E-Waste & Solid Waste Management', 'Climate Change, Acid Rain & Ozone Depletion', 'Disaster Management'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Environmental Laws & Social Issues', ARRAY['Environment Protection Act 1986', 'Air & Water Acts', 'Population Growth & Urbanization', 'Sustainable Development Goals (SDGs)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS203', 'Engineering Mathematics-II', 'Maths-II', 4, 'AKTU', 'Ordinary differential equations, Laplace transforms, Fourier series, sequence/series & complex variables.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Ordinary Differential Equations of Higher Order', ARRAY['Linear ODEs with Constant Coefficients', 'Cauchy-Euler Equations', 'Method of Variation of Parameters', 'Simultaneous Linear ODEs', 'Engineering Applications'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Laplace Transform', ARRAY['Properties of Laplace Transform', 'Unit Step & Dirac Delta Functions', 'Inverse Laplace Transform', 'Convolution Theorem', 'Solving Differential Equations via Laplace'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Sequence, Series & Fourier Series', ARRAY['Convergence Tests (Ratio, Raabe''s, Cauchy)', 'Dirichlet''s Conditions', 'Fourier Series for Arbitrary Periods', 'Half-Range Sine & Cosine Series'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Complex Variable – Differentiation', ARRAY['Analytic Functions & Cauchy-Riemann Equations', 'Harmonic Functions & Milne-Thomson Method', 'Conformal Mapping & Bilinear Transformations'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Complex Variable – Integration', ARRAY['Cauchy''s Integral Theorem & Formula', 'Taylor & Laurent Series', 'Zeros, Poles & Singularities', 'Cauchy''s Residue Theorem & Real Integrals'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS202', 'Engineering Chemistry', 'Chemistry', 4, 'AKTU', 'Atomic & molecular orbitals, spectroscopy, electrochemistry, water treatment, fuels & polymers.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Atomic & Molecular Structure', ARRAY['Molecular Orbital Theory (MOT)', 'Band Theory of Solids', 'Liquid Crystals & Classification', 'Graphite, Fullerenes & Carbon Nanotubes'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Spectroscopic Techniques & Applications', ARRAY['UV-Visible Spectroscopy', 'IR Spectroscopy & Functional Groups', 'NMR Spectroscopy Principles', 'Stereochemistry & Optical Isomerism'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Electrochemistry & Corrosion', ARRAY['Galvanic Cells & Nernst Equation', 'Lead-Acid & Lithium-Ion Batteries', 'Fuel Cells', 'Wet & Dry Corrosion Mechanisms & Prevention'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Water Analysis, Fuels & Combustion', ARRAY['Hardness of Water & EDTA Method', 'Zeolite & Ion-Exchange Softening', 'Calorific Value (Bomb Calorimeter)', 'Proximate & Ultimate Analysis of Coal'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Polymers & Green Chemistry', ARRAY['Addition & Condensation Polymerization', 'Conducting & Biodegradable Polymers', 'Organometallic Compounds', '12 Principles of Green Chemistry'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BEC201', 'Fundamentals of Electronics Engineering', 'Electronics', 3, 'AKTU', 'Semiconductor diodes, BJT/MOSFET, Op-Amps, digital electronics & communication systems.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Semiconductor Diodes & Applications', ARRAY['PN Junction Diode Characteristics', 'Half-Wave, Full-Wave & Bridge Rectifiers', 'Clippers & Clampers', 'Zener Diode Voltage Regulator', 'LED & Photodiode'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'BJT & Field Effect Transistors', ARRAY['BJT Construction & CE/CB/CC Configurations', 'Load Line & Q-Point', 'JFET & Depletion/Enhancement MOSFET', 'MOSFET as Switch & Amplifier'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Operational Amplifiers', ARRAY['Ideal Op-Amp Characteristics', 'Inverting & Non-Inverting Amplifiers', 'Summing, Integrator & Differentiator Circuits', 'Comparator & Voltage Follower'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Digital Electronics', ARRAY['Number Systems & Boolean Algebra', 'Logic Gates & De Morgan''s Laws', 'SOP/POS & K-Map Simplification (up to 4 variables)', 'Combinational Logic Overview'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Communication Engineering & IoT', ARRAY['Elements of Communication Systems', 'Amplitude & Frequency Modulation (AM/FM)', 'Wireless & Cellular Basics', 'Sensors & IoT System Architecture'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BME201', 'Fundamentals of Mechanical Engineering', 'Mechanical', 3, 'AKTU', 'Engineering mechanics, IC engines, refrigeration, fluid mechanics & mechatronics.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Mechanics & Strength of Materials', ARRAY['Force Systems & Equilibrium', 'Stress-Strain Curve & Hooke''s Law', 'Elastic Constants', 'Beams, Supports & Bending Moment Concepts'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Introduction to IC Engines & Electric Vehicles', ARRAY['2-Stroke & 4-Stroke SI/CI Engines', 'EV Architecture & Components', 'Hybrid Electric Vehicles (HEV)', 'Battery & Motor Overview'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Refrigeration & Air-Conditioning', ARRAY['Refrigeration Cycles & COP', 'Domestic Refrigerator & Window AC', 'Psychrometric Properties', 'Human Comfort Conditions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Fluid Mechanics & Applications', ARRAY['Fluid Properties & Pascal''s Law', 'Continuity & Bernoulli''s Equation', 'Centrifugal Pumps & Hydraulic Turbines'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Measurements & Mechatronics', ARRAY['Error Analysis & Calibration', 'Temperature, Pressure & Flow Sensors', 'Actuators (Hydraulic, Pneumatic, Electrical)', 'Robotics & Mechatronics Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS205', 'Soft Skills & Technical Communication', 'Soft Skills', 3, 'AKTU', 'Applied grammar, technical writing, presentation skills, leadership & workplace communication.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Applied Grammar & Usage', ARRAY['Subject-Verb Agreement', 'Tenses & Active/Passive Voice', 'Prefix, Suffix & Vocabulary Building', 'Common Errors in Technical Writing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Listening & Speaking Skills', ARRAY['Active Listening Barriers', 'Pronunciation & Intonation', 'Group Discussions & Debate Techniques', 'Interview Skills'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Reading & Comprehension', ARRAY['Skimming & Scanning', 'Critical Reading', 'Précis & Abstract Writing', 'Comprehension Practice'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Technical & Business Writing', ARRAY['Formal Emails & Memos', 'Technical Reports & Proposals', 'Resume & Cover Letter Design', 'Minutes of Meeting'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Presentation & Personality Development', ARRAY['Body Language & Non-Verbal Cues', 'Stress & Time Management', 'Leadership & Team Dynamics', 'Professional Ethics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS301', 'Data Structures', 'DSA', 4, 'AKTU', 'Arrays, linked lists, stacks, queues, trees, balanced trees, graphs, sorting & hashing.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction, Arrays & Linked Lists', ARRAY['Asymptotic Notations (O, Ω, Θ)', 'Time & Space Complexity', '1D/2D/Sparse Arrays', 'Singly Linked List', 'Doubly & Circular Linked Lists', 'Polynomial Addition'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Stacks, Queues & Recursion', ARRAY['Array & Linked Stack', 'Infix to Postfix Conversion & Evaluation', 'Recursion & Tail Recursion', 'Circular Queue, Deque & Priority Queue'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Searching, Sorting & Hashing', ARRAY['Sequential & Binary Search', 'Insertion, Selection & Bubble Sort', 'Merge Sort, Quick Sort, Heap Sort & Radix Sort', 'Hash Functions & Collision Resolution'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Trees & Balanced Search Trees', ARRAY['Binary Tree Traversals (Inorder, Preorder, Postorder)', 'Binary Search Tree (BST)', 'AVL Tree Rotations', 'B-Trees & B+ Trees', 'Threaded Binary Trees'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Graphs & Graph Algorithms', ARRAY['Graph Representations', 'BFS & DFS Traversals', 'Minimum Spanning Tree (Prim''s & Kruskal''s)', 'Dijkstra''s Shortest Path', 'Floyd-Warshall & Topological Sort'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS302', 'Computer Organization and Architecture', 'COA', 4, 'AKTU', 'Bus architecture, arithmetic unit, control unit, pipelining, memory hierarchy & I/O organization.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction & Bus Architecture', ARRAY['Functional Units of Digital Computer', 'Bus Architecture & Bus Arbitration', 'Register Transfer Language (RTL)', 'Processor Organization & Addressing Modes'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Arithmetic & Logic Unit', ARRAY['Signed Number Representation', 'Look-Ahead Carry Adder', 'Booth''s Multiplication Algorithm', 'Restoring & Non-Restoring Division', 'IEEE 754 Floating Point'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Control Unit & Pipelining', ARRAY['Instruction Cycle & Execution', 'Hardwired vs Microprogrammed Control', 'RISC vs CISC', 'Instruction Pipelining & Pipeline Hazards'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Memory Organization', ARRAY['Memory Hierarchy', 'RAM, ROM & Associative Memory', 'Cache Memory Mapping (Direct, Associative, Set-Associative)', 'Virtual Memory & Paging Replacement'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Input/Output Organization', ARRAY['Peripheral Devices & I/O Interface', 'Programmed I/O & Interrupt-Driven I/O', 'DMA Controller', 'Serial Communication Standards'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS303', 'Discrete Structures & Theory of Logic', 'DSTL', 3, 'AKTU', 'Set theory, relations, functions, posets, lattices, boolean algebra, propositional logic & graphs.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Set Theory, Relations & Functions', ARRAY['Operations on Sets & Venn Diagrams', 'Equivalence Relations & Partitions', 'Closure of Relations & Warshall''s Algorithm', 'Types of Functions & Composition'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Posets, Lattices & Boolean Algebra', ARRAY['Partially Ordered Sets & Hasse Diagrams', 'Lattices & Properties', 'Bounded, Complemented & Distributive Lattices', 'Boolean Algebra & K-Map'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Theory of Logic', ARRAY['Propositional Logic & Truth Tables', 'Tautologies, Contradictions & Equivalences', 'Rules of Inference', 'Predicate Logic & Quantifiers', 'Mathematical Induction'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Algebraic Structures', ARRAY['Groups, Subgroups & Cyclic Groups', 'Lagrange''s Theorem', 'Normal Subgroups & Homomorphisms', 'Rings, Integral Domains & Fields'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Graphs, Trees & Combinatorics', ARRAY['Pigeonhole Principle', 'Recurrence Relations & Generating Functions', 'Planar Graphs & Euler''s Formula', 'Graph Coloring, Hamiltonian & Eulerian Paths'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCC301', 'Cyber Security', 'Cyber Security', 2, 'AKTU', 'Cyber crime landscape, attacks, cyber security tools, digital forensics & IT Act compliance.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Cyber Crime', ARRAY['Cyber Crime Classification', 'CIA Triad', 'Cyber Criminals & Attack Vectors', 'Legal Perspectives & Indian IT Act 2000'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Cyber Offenses & Social Engineering', ARRAY['Phishing, Identity Theft & Ransomware', 'Password Cracking & Keyloggers', 'SQL Injection & XSS Overview', 'DoS & DDoS Attacks'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Mobile & Wireless Security', ARRAY['Security Challenges in Mobile Devices', 'Bluetooth & Wi-Fi Vulnerabilities', 'Authentication Protocols', 'Credit Card & UPI Frauds'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Tools & Methods in Cyber Crime', ARRAY['Proxy Servers & Anonymizers', 'Steganography', 'Buffer Overflow Basics', 'Network Reconnaissance Tools'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Digital Forensics & Cyber Laws', ARRAY['Digital Forensics Lifecycle', 'Evidence Collection & Chain of Custody', 'Intellectual Property Rights', 'Cyber Security Best Practices'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCC302', 'Python Programming', 'Python', 2, 'AKTU', 'Python syntax, data structures, functions, OOP, file handling & standard data science libraries.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Python Basics & Control Flow', ARRAY['Python Interpreter & Expressions', 'Variables & Data Types', 'Conditional Statements', 'Loops & Comprehensions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Strings, Lists, Tuples & Dictionaries', ARRAY['String Slicing & Methods', 'List Operations & Nested Lists', 'Tuples & Sets', 'Dictionaries & Hash Lookup'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Functions, Modules & File I/O', ARRAY['Lambda, Map, Filter & Reduce', 'Recursion', 'Modules & Packages', 'File Reading/Writing & Exception Handling'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Object-Oriented Python', ARRAY['Classes & Objects', 'Inheritance & Polymorphism', 'Encapsulation', 'Iterators & Generators'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Libraries & GUI/Data Intro', ARRAY['NumPy Arrays & Vectorization', 'Pandas DataFrames', 'Matplotlib Visualization', 'Tkinter & Regex Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS401', 'Operating Systems', 'OS', 4, 'AKTU', 'OS architecture, process scheduling, synchronization, deadlocks, memory & disk management.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Operating Systems', ARRAY['OS Types (Batch, Time-Sharing, Real-Time, Distributed)', 'System Calls & Kernel Architecture', 'Process Concept & PCB', 'Threads & Multithreading Models'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'CPU Scheduling & Synchronization', ARRAY['Scheduling Criteria', 'FCFS, SJF, SRTF, Round Robin & Priority Scheduling', 'Critical Section Problem', 'Semaphores, Mutex & Classical Problems (Producer-Consumer, Dining Philosophers)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Deadlocks', ARRAY['Deadlock Characterization', 'Resource Allocation Graph', 'Deadlock Prevention & Avoidance (Banker''s Algorithm)', 'Deadlock Detection & Recovery'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Memory Management', ARRAY['Contiguous Allocation & Fragmentation', 'Paging & Segmentation', 'Virtual Memory & Demand Paging', 'Page Replacement (FIFO, Optimal, LRU) & Thrashing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'File Systems & Disk Scheduling', ARRAY['File Concepts & Access Methods', 'Directory Structures & Allocation', 'Disk Scheduling (FCFS, SSTF, SCAN, C-SCAN)', 'I/O Hardware & RAID Levels'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS402', 'Theory of Automata and Formal Languages', 'TAFL', 4, 'AKTU', 'Finite automata, regular expressions, context-free grammars, pushdown automata & Turing machines.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Finite Automata', ARRAY['Alphabets, Strings & Languages', 'Deterministic Finite Automata (DFA)', 'NFA & NFA with Epsilon Transitions', 'Equivalence of NFA & DFA', 'Minimization of DFA', 'Mealy & Moore Machines'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Regular Expressions & Languages', ARRAY['Regular Expressions & Identities', 'Arden''s Theorem', 'Pumping Lemma for Regular Languages', 'Closure Properties & Decision Algorithms'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Context-Free Grammars (CFG)', ARRAY['Derivations & Parse Trees', 'Ambiguity in CFGs', 'Simplification of CFG', 'Chomsky Normal Form (CNF)', 'Greibach Normal Form (GNF)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Pushdown Automata (PDA)', ARRAY['PDA Definition & Instantaneous Descriptions', 'Deterministic vs Non-Deterministic PDA', 'Equivalence of PDA and CFG', 'Pumping Lemma for CFLs'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Turing Machines & Undecidability', ARRAY['Standard Turing Machine Design', 'Multi-Tape & Non-Deterministic TMs', 'Chomsky Hierarchy', 'Halting Problem & Undecidability', 'Post Correspondence Problem'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS403', 'Object Oriented Programming with Java', 'OOP Java', 3, 'AKTU', 'Java fundamentals, OOP pillars, exception handling, multithreading, collections & Spring Boot intro.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Java Basics & OOP Foundations', ARRAY['JVM, JRE & Bytecode', 'Classes, Objects & Constructors', 'this, static & final Keywords', 'Access Modifiers & Packages'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Inheritance, Polymorphism & Interfaces', ARRAY['Method Overloading & Overriding', 'super Keyword', 'Abstract Classes & Interfaces', 'Functional Interfaces & Lambda Expressions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Exception Handling & Multithreading', ARRAY['try-catch-finally & throw/throws', 'Custom Exceptions', 'Thread Lifecycle & Runnable', 'Synchronization & Inter-Thread Communication'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Java Collections & Streams', ARRAY['ArrayList, LinkedList, HashSet & HashMap', 'Comparable & Comparator', 'Stream API & Method References', 'Generics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Java I/O, JDBC & Modern Java', ARRAY['Byte & Character Streams', 'Serialization', 'JDBC Database Connectivity', 'Records, Sealed Classes & Spring Boot Overview'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS403', 'Mathematics-IV (Numerical & Statistical Techniques)', 'Maths-IV', 4, 'AKTU', 'PDEs, numerical solutions, statistical distributions, hypothesis testing & curve fitting.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Partial Differential Equations', ARRAY['Formation of PDEs', 'Lagrange''s Linear Equations', 'Charpit''s Method', 'Higher Order Linear PDEs with Constant Coefficients'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Applications of PDEs', ARRAY['Method of Separation of Variables', '1D Wave Equation', '1D Heat Equation', '2D Laplace Equation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Statistical Techniques-I', ARRAY['Measures of Central Tendency & Dispersion', 'Moments, Skewness & Kurtosis', 'Curve Fitting (Least Squares)', 'Correlation & Regression Analysis'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Probability Distributions', ARRAY['Random Variables', 'Binomial Distribution', 'Poisson Distribution', 'Normal Distribution & Applications'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Sampling & Hypothesis Testing', ARRAY['Null & Alternative Hypotheses', 't-Test, F-Test & Chi-Square Test', 'ANOVA Basics', 'Statistical Quality Control Charts'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BVE401', 'Universal Human Values & Professional Ethics', 'UHV', 3, 'AKTU', 'Value education, harmony in self/family/society/nature & holistic engineering ethics.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Value Education', ARRAY['Need & Guidelines for Value Education', 'Self-Exploration Process', 'Natural Acceptance', 'Continuous Happiness & Prosperity'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Harmony in the Human Being', ARRAY['Self (''I'') & Body Coexistence', 'Understanding Needs of Self & Body', 'Sanyam & Swasthya'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Harmony in Family & Society', ARRAY['Trust & Respect as Foundation Values', 'Nine Universal Values in Relationships', 'Comprehensive Human Goal'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Harmony in Nature & Existence', ARRAY['Four Orders of Nature', 'Interconnectedness & Mutual Fulfillment', 'Coexistence in Space'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Implications on Professional Ethics', ARRAY['Ethical Human Conduct', 'Humanistic Engineering Systems', 'Social Responsibility & Sustainable Tech'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS501', 'Database Management System', 'DBMS', 4, 'AKTU', 'ER modeling, relational algebra, SQL, normalization (1NF-BCNF), transactions & concurrency control.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Database System Concepts & ER Modeling', ARRAY['File System vs DBMS', 'Three-Schema Architecture', 'Data Independence', 'ER & EER Diagrams', 'Keys, Cardinality & Generalization'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Relational Data Model & SQL', ARRAY['Relational Algebra Operations', 'Tuple & Domain Relational Calculus', 'SQL DDL, DML & Aggregate Queries', 'Joins, Subqueries, Views & Triggers'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Database Design & Normalization', ARRAY['Functional Dependencies & Armstrong''s Axioms', 'Attribute Closure & Canonical Cover', '1NF, 2NF, 3NF, BCNF & 4NF', 'Lossless & Dependency-Preserving Decomposition'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Transaction Processing Concepts', ARRAY['ACID Properties', 'Transaction States', 'Serializability (Conflict & View)', 'Recoverability & Cascadeless Schedules'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Concurrency Control & Recovery', ARRAY['Lock-Based Protocols & Two-Phase Locking (2PL)', 'Timestamp Ordering & Validation', 'Deadlock Handling in DBMS', 'Log-Based Recovery & Checkpoints'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS502', 'Web Technology', 'Web Tech', 3, 'AKTU', 'HTML5, CSS3, JavaScript, XML, Servlets, JSP, JDBC & RESTful web services.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Web Fundamentals & HTML5/CSS3', ARRAY['HTTP/HTTPS Protocol', 'Semantic HTML5 Elements & Forms', 'CSS3 Box Model, Flexbox & Grid', 'Responsive Design & Media Queries'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'JavaScript & DOM Scripting', ARRAY['ES6+ Features & Functions', 'DOM Manipulation & Events', 'Form Validation', 'Async JS, Promises & Fetch API'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'XML, JSON & AJAX', ARRAY['XML Syntax, DTD & XML Schema', 'XSLT & DOM/SAX Parsers', 'JSON Data Interchange', 'Asynchronous Client-Server Updates'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Server-Side Java: Servlets & JSP', ARRAY['Servlet Lifecycle & Session Tracking', 'Cookies & HttpSession', 'JSP Directives, Scriptlets & JSTL', 'MVC Pattern'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'JDBC & Modern Backend Frameworks', ARRAY['JDBC Drivers & PreparedStatement', 'Spring Boot & REST API Basics', 'Web Security (CORS, CSRF, XSS Prevention)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS503', 'Design and Analysis of Algorithms', 'DAA', 4, 'AKTU', 'Asymptotic analysis, divide & conquer, greedy, dynamic programming, backtracking & NP-completeness.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Asymptotic Analysis & Advanced Data Structures', ARRAY['Recurrences & Master Theorem', 'Amortized Analysis', 'Red-Black Trees', 'Binomial & Fibonacci Heaps', 'Disjoint Sets'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Divide & Conquer and Greedy Algorithms', ARRAY['Strassen''s Matrix Multiplication', 'Quick Sort & Merge Sort Analysis', 'Activity Selection & Fractional Knapsack', 'Huffman Coding'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Dynamic Programming', ARRAY['0/1 Knapsack', 'Matrix Chain Multiplication', 'Longest Common Subsequence (LCS)', 'All-Pairs Shortest Path (Floyd-Warshall)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Backtracking & Branch and Bound', ARRAY['N-Queens Problem', 'Sum of Subsets & Graph Coloring', 'Hamiltonian Cycle', '0/1 Knapsack & TSP via Branch and Bound'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'String Matching & NP-Completeness', ARRAY['Naive, Rabin-Karp & KMP String Matching', 'P, NP, NP-Hard & NP-Complete Classes', 'Cook''s Theorem & Approximation Algorithms'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCSE51', 'Machine Learning Techniques', 'ML Tech', 3, 'AKTU', 'Supervised/unsupervised learning, Bayesian learning, SVM, decision trees & neural networks.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Machine Learning', ARRAY['Well-Posed Learning Problems', 'Supervised, Unsupervised & Reinforcement Learning', 'Bias-Variance Tradeoff', 'Gradient Descent'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Regression & Decision Trees', ARRAY['Linear & Logistic Regression', 'ID3 & CART Decision Trees', 'Information Gain & Gini Impurity', 'Overfitting & Pruning'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Bayesian Learning & Instance-Based Methods', ARRAY['Bayes Theorem & Naive Bayes Classifier', 'Maximum Likelihood Estimation', 'k-Nearest Neighbors (k-NN)', 'EM Algorithm'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Support Vector Machines & Neural Nets', ARRAY['Optimal Separating Hyperplane', 'Kernel Trick (RBF, Polynomial)', 'Perceptron & Backpropagation', 'Activation Functions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Ensemble Methods & Clustering', ARRAY['Bagging & Random Forest', 'AdaBoost & Gradient Boosting', 'K-Means & Hierarchical Clustering', 'Evaluation Metrics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCSE52', 'Object Oriented System Design with C++', 'OOSD C++', 3, 'AKTU', 'UML modeling, design patterns, C++ classes, templates, polymorphism & STL.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Object Modeling & UML', ARRAY['Object-Oriented Concepts', 'Class & Object Diagrams', 'Use Case & Sequence Diagrams', 'State & Activity Diagrams'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'System Architecture & Design Patterns', ARRAY['Architectural Styles', 'SOLID Principles', 'Creational Patterns (Singleton, Factory)', 'Behavioral Patterns (Observer, Strategy)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'C++ Foundations & Classes', ARRAY['Namespaces & References', 'Constructors, Destructors & Copy Constructors', 'Friend Functions', 'Operator Overloading'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Inheritance & Polymorphism in C++', ARRAY['Single, Multiple & Virtual Inheritance', 'Virtual Functions & Abstract Classes', 'Dynamic Binding & vtable'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Templates, Exceptions & STL', ARRAY['Function & Class Templates', 'Exception Handling', 'STL Containers (vector, map, set)', 'Iterators & Algorithms'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS601', 'Software Engineering', 'SE', 4, 'AKTU', 'SDLC models, Agile, SRS, software architecture, testing strategies & project management.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction & SDLC Models', ARRAY['Software Crisis & Characteristics', 'Waterfall, Iterative, Spiral & V-Model', 'Agile Manifesto, Scrum & Kanban'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Software Requirements Engineering', ARRAY['Elicitation Techniques', 'Functional & Non-Functional Requirements', 'IEEE SRS Document Structure', 'DFD & Decision Tables'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Software Design', ARRAY['Cohesion & Coupling', 'Function-Oriented vs Object-Oriented Design', 'Architectural Patterns (MVC, Microservices)', 'UI/UX Principles'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Software Testing', ARRAY['Verification vs Validation', 'Black-Box (Equivalence, BVA) & White-Box (Basis Path, Cyclomatic Complexity)', 'Unit, Integration, System & Regression Testing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Project Management & Maintenance', ARRAY['Effort Estimation (COCOMO Model)', 'Risk Management & SCM', 'Software Maintenance Types', 'ISO 9000 & CMMI'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS602', 'Compiler Design', 'CD', 4, 'AKTU', 'Lexical analysis, LL/LR parsing, syntax-directed translation, intermediate code & optimization.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction & Lexical Analysis', ARRAY['Phases of a Compiler', 'Bootstrapping & Cross Compilers', 'Tokens, Patterns & Lexemes', 'Lexical Analyzer Generator (LEX)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Syntax Analysis – Top-Down & Bottom-Up', ARRAY['Left Recursion & Factoring', 'FIRST & FOLLOW Sets', 'LL(1) Parsing', 'Operator Precedence & Shift-Reduce Parsing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'LR Parsers & Syntax-Directed Translation', ARRAY['SLR, CLR & LALR Parsers', 'YACC Overview', 'Synthesized & Inherited Attributes', 'S-Attributed & L-Attributed Definitions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Intermediate Code & Run-Time Environment', ARRAY['Three-Address Code (Quadruples, Triples)', 'Type Checking', 'Symbol Table Organization', 'Activation Records & Heap Allocation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Code Optimization & Generation', ARRAY['Basic Blocks & Flow Graphs', 'DAG Representation', 'Peephole & Loop Optimization', 'Register Allocation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS603', 'Computer Networks', 'CN', 4, 'AKTU', 'OSI/TCP-IP models, data link, MAC, routing algorithms, TCP/UDP & application layer.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction & Physical Layer', ARRAY['Network Topologies', 'OSI Reference Model & TCP/IP Suite', 'Transmission Media', 'Multiplexing & Switching Techniques'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Data Link Layer & MAC Sublayer', ARRAY['Framing & Error Detection (CRC, Hamming)', 'Flow Control (Stop-and-Wait, Go-Back-N, Selective Repeat)', 'CSMA/CD & CSMA/CA', 'IEEE 802.3 & 802.11'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Network Layer', ARRAY['IPv4 Addressing & Subnetting', 'IPv6 Overview', 'Routing Algorithms (Distance Vector, Link State, Dijkstra)', 'OSPF, BGP & NAT'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Transport Layer', ARRAY['Process-to-Process Delivery', 'UDP Header & Uses', 'TCP Three-Way Handshake', 'Flow & Congestion Control (Leaky/Token Bucket)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Application Layer & Network Security', ARRAY['DNS, DHCP, HTTP/HTTPS, SMTP & FTP', 'Cryptography Basics (AES, RSA)', 'SSL/TLS & Firewalls'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCSE61', 'Big Data & Data Analytics', 'Big Data', 3, 'AKTU', 'Hadoop ecosystem, HDFS, MapReduce, NoSQL databases, Spark & streaming analytics.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Big Data', ARRAY['5Vs of Big Data', 'Structured vs Unstructured Data', 'CAP Theorem', 'Distributed Computing Challenges'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'HDFS & Hadoop Ecosystem', ARRAY['HDFS Architecture (NameNode, DataNode)', 'YARN Resource Management', 'Hive & Pig Overview'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'MapReduce Programming', ARRAY['Map & Reduce Phases', 'Shuffle & Sort', 'Combiners & Partitioners', 'WordCount & Join Patterns'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'NoSQL Databases', ARRAY['Key-Value, Document, Column-Family & Graph DBs', 'MongoDB & Cassandra Basics', 'Eventual Consistency'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Apache Spark & Real-Time Processing', ARRAY['RDDs & DataFrames', 'Spark SQL & MLlib', 'Kafka & Spark Streaming'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BNC601', 'Constitution of India, Law and Engineering', 'Constitution', 2, 'AKTU', 'Indian Constitution, fundamental rights, parliamentary system, engineering laws & IPR.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Constitutional Framework', ARRAY['Historical Background & Preamble', 'Salient Features of Constitution', 'Federal Structure'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Fundamental Rights & Duties', ARRAY['Articles 14–32', 'Directive Principles of State Policy', 'Fundamental Duties'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Union & State Government', ARRAY['President, Prime Minister & Parliament', 'Governor & State Legislature', 'Judiciary & Judicial Review'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Engineering Laws & Contracts', ARRAY['Indian Contract Act', 'Arbitration & Dispute Resolution', 'Labour & Factory Acts'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Intellectual Property & Cyber Governance', ARRAY['Patents, Copyrights & Trademarks', 'Corporate Governance', 'Right to Information (RTI)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 7 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS701', 'Artificial Intelligence', 'AI', 3, 'AKTU', 'Intelligent agents, uninformed/heuristic search, adversarial games, logic & probabilistic AI.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction & Intelligent Agents', ARRAY['History & Foundations of AI', 'Turing Test & Rationality', 'PEAS Representation', 'Agent Architectures'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Search Strategies', ARRAY['Uninformed Search (BFS, DFS, UCS, IDDFS)', 'Heuristic Search (Greedy Best-First, A*, AO*)', 'Local Search (Hill Climbing, Simulated Annealing)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Adversarial Search & CSP', ARRAY['Game Trees & Minimax Algorithm', 'Alpha-Beta Pruning', 'Constraint Satisfaction Problems (Backtracking & Arc Consistency)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Knowledge Representation & Reasoning', ARRAY['Propositional & First-Order Logic (FOL)', 'Unification & Resolution', 'Forward & Backward Chaining', 'Semantic Networks & Frames'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Uncertainty & Planning', ARRAY['Bayesian Networks & Bayes'' Rule', 'Fuzzy Logic', 'Classical Planning & STRIPS', 'Introduction to Reinforcement Learning'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 7 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS702', 'Cloud Computing', 'Cloud', 3, 'AKTU', 'Cloud models, virtualization, Docker/Kubernetes, cloud security & serverless architectures.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Cloud Computing Fundamentals', ARRAY['NIST Definition & Characteristics', 'IaaS, PaaS & SaaS', 'Public, Private & Hybrid Clouds', 'Cloud Economics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Virtualization & Containers', ARRAY['Hypervisors (Type-1 & Type-2)', 'CPU, Memory & Network Virtualization', 'Docker Containers & Kubernetes Orchestration'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Cloud Storage & Networking', ARRAY['Object, Block & File Storage', 'CDN & Load Balancing', 'VPC & Software-Defined Networking'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Cloud Security & Identity', ARRAY['Shared Responsibility Model', 'IAM, Encryption & Key Management', 'Compliance & Cloud Auditing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Serverless & Cloud Platforms', ARRAY['AWS, GCP & Azure Overview', 'Serverless / FaaS Architecture', 'Auto-Scaling & Multi-Region Deployment'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 7 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCSE71', 'Cryptography & Network Security', 'CNS', 3, 'AKTU', 'Symmetric/asymmetric ciphers, AES, RSA, hashing, digital signatures & TLS/IPSec.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Classical & Symmetric Ciphers', ARRAY['Substitution & Transposition Ciphers', 'Stream vs Block Ciphers', 'DES & Feistel Structure', 'AES Algorithm'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Number Theory & Public Key Cryptography', ARRAY['Modular Arithmetic & Euler''s Totient', 'RSA Algorithm', 'Diffie-Hellman Key Exchange', 'Elliptic Curve Cryptography'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Hash Functions & Digital Signatures', ARRAY['MD5, SHA-256 & Collision Resistance', 'HMAC', 'Digital Signatures & PKI / X.509 Certificates'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Authentication & Email Security', ARRAY['Kerberos', 'PGP & S/MIME', 'Two-Factor & OAuth2 Flows'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Network & Web Security Protocols', ARRAY['IPSec (AH & ESP)', 'SSL/TLS Handshake', 'Firewalls & Intrusion Detection Systems'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 8 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS801', 'Distributed Systems & Blockchain', 'Distributed Systems', 3, 'AKTU', 'Logical clocks, consensus, fault tolerance, Raft/Paxos & blockchain architecture.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Distributed Systems Architecture', ARRAY['Goals & Transparency', 'RPC & gRPC', 'CAP Theorem & Consistency Models'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Time, Clocks & Global State', ARRAY['Lamport Logical Clocks', 'Vector Clocks', 'Chandy-Lamport Distributed Snapshot'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Coordination & Consensus', ARRAY['Leader Election (Bully & Ring)', 'Distributed Mutual Exclusion', 'Paxos & Raft Consensus'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Replication & Fault Tolerance', ARRAY['Primary-Backup Replication', 'Two-Phase & Three-Phase Commit', 'Byzantine Fault Tolerance'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Blockchain Fundamentals', ARRAY['Cryptographic Ledgers & Merkle Trees', 'Proof of Work vs Proof of Stake', 'Smart Contracts Overview'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 8 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BOEM81', 'Project Management & Entrepreneurship', 'Entrepreneurship', 3, 'AKTU', 'Tech entrepreneurship, business models, project scheduling (PERT/CPM) & startup finance.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Entrepreneurship Foundations', ARRAY['Entrepreneurial Mindset', 'Innovation & Product-Market Fit', 'Startup Ecosystem in India'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Business Models & Market Research', ARRAY['Lean Canvas', 'Customer Discovery', 'Competitive Analysis & Pricing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Project Planning & Scheduling', ARRAY['Work Breakdown Structure (WBS)', 'PERT & CPM Network Analysis', 'Critical Path & Crashing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Financial Management & Funding', ARRAY['Break-Even Analysis', 'Bootstrapping, Angel & VC Funding', 'Unit Economics & Cash Flow'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Legal, IP & Growth', ARRAY['Company Incorporation', 'Patents & Startup IP', 'Scaling & Exit Strategies'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS103', 'Engineering Mathematics-I', 'Maths-I', 4, 'AKTU', 'Matrices, eigenvalues, calculus & vector calculus forming the math core for AI/ML.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Matrices', ARRAY['Rank & Echelon Form', 'Linear Systems', 'Eigenvalues & Eigenvectors', 'Cayley-Hamilton Theorem'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Differential Calculus-I', ARRAY['Successive Differentiation', 'Leibnitz Theorem', 'Partial Differentiation', 'Euler''s Theorem'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Differential Calculus-II', ARRAY['Taylor & Maclaurin Series', 'Maxima & Minima', 'Lagrange Multipliers', 'Jacobians'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Multiple Integration', ARRAY['Double & Triple Integrals', 'Beta & Gamma Functions', 'Dirichlet''s Integral'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Vector Calculus', ARRAY['Gradient, Divergence & Curl', 'Line & Surface Integrals', 'Green''s, Gauss & Stokes'' Theorems'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS101', 'Programming for Problem Solving', 'C Programming', 3, 'AKTU', 'Algorithm design, C fundamentals, recursion, pointers, structs & file I/O.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Algorithms & C Basics', ARRAY['Flowcharts', 'Data Types & Operators', 'Compilation Process'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Branching & Loops', ARRAY['if-else & switch', 'for, while, do-while Loops'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Arrays, Strings & Functions', ARRAY['1D/2D Arrays', 'String Manipulation', 'Recursion'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Searching, Sorting & Structures', ARRAY['Linear/Binary Search', 'Sorting Algorithms', 'Structures & Unions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Pointers & Files', ARRAY['Pointers', 'Dynamic Memory Allocation', 'File Handling'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 1 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS101', 'Engineering Physics', 'Physics', 4, 'AKTU', 'Quantum mechanics, EM theory, wave optics, lasers & nanomaterials.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Quantum Mechanics', ARRAY['Planck''s Law', 'de-Broglie Waves', 'Schrödinger Equation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Electromagnetic Field Theory', ARRAY['Maxwell''s Equations', 'Poynting Theorem', 'EM Waves'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Wave Optics', ARRAY['Interference', 'Newton''s Rings', 'Diffraction Grating'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Fiber Optics & Lasers', ARRAY['Numerical Aperture', 'Attenuation', 'Ruby & He-Ne Lasers'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Superconductors & Nano-Materials', ARRAY['Meissner Effect', 'Quantum Confinement', 'Nanomaterials'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS203', 'Engineering Mathematics-II', 'Maths-II', 4, 'AKTU', 'ODEs, Laplace transforms, Fourier series & complex analysis.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Higher Order ODEs', ARRAY['Constant Coefficient ODEs', 'Cauchy-Euler Equations', 'Variation of Parameters'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Laplace Transform', ARRAY['Properties & Inverse Laplace', 'Convolution Theorem', 'Solving ODEs'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Sequence & Fourier Series', ARRAY['Convergence Tests', 'Fourier Expansion', 'Half-Range Series'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Complex Differentiation', ARRAY['Analytic Functions', 'Cauchy-Riemann Equations', 'Conformal Mapping'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Complex Integration', ARRAY['Cauchy Integral Formula', 'Laurent Series', 'Residue Theorem'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI201', 'Python for Data Science', 'Python DS', 3, 'AKTU', 'Python data structures, NumPy, Pandas, Matplotlib & exploratory data analysis.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Python Fundamentals', ARRAY['Data Types & Control Flow', 'Functions & Lambdas', 'List & Dict Comprehensions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Object-Oriented Python & Files', ARRAY['Classes & Inheritance', 'Exception Handling', 'CSV/JSON File I/O'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Numerical Computing with NumPy', ARRAY['ndarray Creation & Indexing', 'Broadcasting', 'Linear Algebra & Matrix Ops'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Data Wrangling with Pandas', ARRAY['Series & DataFrames', 'Missing Data Imputation', 'GroupBy, Merge & Pivot'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Data Visualization & EDA', ARRAY['Matplotlib Plots', 'Seaborn Statistical Charts', 'Outlier Detection & Feature Scaling'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 2 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAS202', 'Engineering Chemistry', 'Chemistry', 4, 'AKTU', 'Molecular orbitals, spectroscopy, electrochemistry, water analysis & polymers.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Atomic & Molecular Structure', ARRAY['MOT', 'Band Theory', 'Nanotubes & Fullerenes'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Spectroscopy', ARRAY['UV-Vis', 'IR Spectroscopy', 'NMR Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Electrochemistry & Batteries', ARRAY['Nernst Equation', 'Li-Ion & Fuel Cells', 'Corrosion'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Water & Fuels', ARRAY['EDTA Hardness', 'Ion Exchange', 'Calorific Value'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Polymers & Green Chemistry', ARRAY['Polymerization', 'Biodegradable Polymers', 'Green Synthesis'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS301', 'Data Structures', 'DSA', 4, 'AKTU', 'Arrays, linked lists, stacks, queues, trees, AVL/B-trees, graphs & hashing.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction & Linked Lists', ARRAY['Asymptotic Complexity', 'Arrays', 'Singly, Doubly & Circular Lists'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Stacks & Queues', ARRAY['Stack Applications', 'Recursion', 'Circular & Priority Queues'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Searching, Sorting & Hashing', ARRAY['Binary Search', 'Merge/Quick/Heap Sort', 'Hash Tables'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Trees & Balanced Trees', ARRAY['Binary Trees & BST', 'AVL Rotations', 'B-Trees'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Graphs', ARRAY['BFS & DFS', 'MST (Prim & Kruskal)', 'Dijkstra & Topological Sort'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI301', 'Mathematical Foundations & AI Basics', 'Math & AI', 4, 'AKTU', 'Discrete math, linear algebra, logic & foundations of intelligent agents (AKTU BAI301).')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Set Theory, Relations & Algebraic Structures', ARRAY['Sets & Relations', 'Groups, Rings & Fields', 'Equivalence Partitions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Propositional & Predicate Logic', ARRAY['Truth Tables & Equivalences', 'Inference Rules', 'Quantifiers & Proofs'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Combinatorics & Recurrence Relations', ARRAY['Counting & Pigeonhole Principle', 'Recurrence Relations', 'Generating Functions'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Graph Theory & Trees', ARRAY['Eulerian & Hamiltonian Graphs', 'Planar Graphs', 'Graph Coloring & Trees'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Boolean Algebra & AI Agent Intro', ARRAY['Lattices & Boolean Algebra', 'Intelligent Agent Structure', 'State-Space Search Intro'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 3 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS302', 'Computer Organization and Architecture', 'COA', 4, 'AKTU', 'ALU, control unit, pipelining, cache memory & GPU/parallel architecture basics.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Bus & Processor Organization', ARRAY['RTL', 'Bus Arbitration', 'Addressing Modes'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Arithmetic Unit', ARRAY['Booth''s Multiplication', 'Division Algorithms', 'IEEE 754 Floating Point'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Control & Pipelining', ARRAY['Hardwired vs Microprogrammed', 'Pipeline Hazards'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Memory Hierarchy', ARRAY['Cache Mapping', 'Virtual Memory & Paging'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'I/O & Parallelism', ARRAY['Interrupts & DMA', 'Vector & GPU Computing Intro'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS401', 'Operating Systems', 'OS', 4, 'AKTU', 'Processes, threads, CPU scheduling, synchronization, deadlocks & virtual memory.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'OS & Process Management', ARRAY['System Calls', 'Processes & Threads'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Scheduling & Synchronization', ARRAY['FCFS, SJF, RR', 'Semaphores & Mutex'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Deadlocks', ARRAY['Prevention', 'Banker''s Algorithm', 'Detection'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Memory Management', ARRAY['Paging & Segmentation', 'Demand Paging & LRU'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Storage & File Systems', ARRAY['File Allocation', 'Disk Scheduling', 'RAID'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI401', 'Artificial Intelligence & Knowledge Representation', 'AI & KR', 4, 'AKTU', 'Uninformed & heuristic search, CSP, first-order logic, Bayesian networks & planning.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Intelligent Agents & Uninformed Search', ARRAY['PEAS & Agent Types', 'BFS, DFS, UCS & IDDFS'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Heuristic Search & CSP', ARRAY['Greedy Best-First & A*', 'Hill Climbing & Simulated Annealing', 'Constraint Satisfaction'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Knowledge Representation & Logic', ARRAY['Propositional & First-Order Logic', 'Forward/Backward Chaining', 'Ontologies'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Reasoning Under Uncertainty', ARRAY['Bayes'' Rule', 'Bayesian Belief Networks', 'Fuzzy Logic Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Planning & Learning Overview', ARRAY['STRIPS & Goal Stack Planning', 'Decision Trees', 'Reinforcement Learning Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 4 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI402', 'Probability & Statistics for Machine Learning', 'Stats for ML', 4, 'AKTU', 'Probability distributions, Bayesian inference, MLE/MAP, hypothesis testing & PCA.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Probability & Random Variables', ARRAY['Conditional Probability & Bayes Theorem', 'Discrete & Continuous PDFs/CDFs', 'Expectation & Variance'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Key Distributions', ARRAY['Bernoulli, Binomial & Poisson', 'Gaussian (Normal) & Multivariate Normal', 'Exponential & Chi-Square'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Parameter Estimation', ARRAY['Maximum Likelihood Estimation (MLE)', 'Maximum A Posteriori (MAP)', 'Bias & Consistency of Estimators'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Hypothesis Testing & ANOVA', ARRAY['p-Values & Confidence Intervals', 't-Test, z-Test & Chi-Square Test', 'One-Way ANOVA'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Multivariate Statistics & PCA', ARRAY['Covariance & Correlation Matrices', 'Eigen-Decomposition', 'Principal Component Analysis (PCA)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI501', 'Machine Learning', 'ML', 4, 'AKTU', 'Linear/logistic regression, SVM, decision trees, ensembles, clustering & model evaluation.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Introduction to Machine Learning', ARRAY['Supervised vs Unsupervised', 'Bias-Variance Tradeoff', 'Gradient Descent & Regularization (L1/L2)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Regression & Classification', ARRAY['Linear & Ridge Regression', 'Logistic Regression', 'Naive Bayes & k-NN'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Support Vector Machines & Decision Trees', ARRAY['Maximum Margin Classifier', 'Kernel Trick (RBF, Poly)', 'ID3 & CART Trees'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Ensemble Learning & Dimensionality Reduction', ARRAY['Bagging & Random Forest', 'AdaBoost, Gradient Boosting & XGBoost', 'PCA & LDA'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Clustering & Model Evaluation', ARRAY['K-Means, Hierarchical & DBSCAN', 'Precision, Recall, F1 & ROC-AUC', 'Cross-Validation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS501', 'Database Management System', 'DBMS', 4, 'AKTU', 'ER model, relational algebra, SQL, normalization, transactions & concurrency control.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'ER Modeling & Architecture', ARRAY['Three-Schema Architecture', 'ER & EER Diagrams', 'Keys'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Relational Model & SQL', ARRAY['Relational Algebra', 'SQL Joins & Views', 'Triggers'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Normalization', ARRAY['Functional Dependencies', '1NF, 2NF, 3NF, BCNF', 'Lossless Decomposition'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Transactions', ARRAY['ACID Properties', 'Conflict & View Serializability'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Concurrency & Recovery', ARRAY['Two-Phase Locking', 'Timestamp Ordering', 'Log Recovery'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 5 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS503', 'Design and Analysis of Algorithms', 'DAA', 4, 'AKTU', 'Recurrences, divide & conquer, greedy, dynamic programming, backtracking & NP-completeness.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Complexity & Heaps', ARRAY['Asymptotic Analysis', 'Master Theorem', 'Red-Black Trees'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Divide & Conquer & Greedy', ARRAY['Quick/Merge Sort', 'Huffman Coding', 'Fractional Knapsack'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Dynamic Programming', ARRAY['0/1 Knapsack', 'Matrix Chain Multiplication', 'LCS & Floyd-Warshall'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Backtracking & Branch and Bound', ARRAY['N-Queens', 'Graph Coloring', 'TSP'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'String Matching & NP-Completeness', ARRAY['KMP & Rabin-Karp', 'P, NP & NP-Complete'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI601', 'Machine Learning Techniques & Applications', 'Applied ML', 4, 'AKTU', 'Feature engineering, probabilistic graphical models, recommender systems & time-series ML.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Advanced Feature Engineering', ARRAY['Feature Selection (Filter, Wrapper, Embedded)', 'Target Encoding & Handling Imbalance (SMOTE)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Probabilistic Graphical Models', ARRAY['Markov Random Fields', 'Hidden Markov Models (HMM)', 'Viterbi Algorithm'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Recommender Systems', ARRAY['Content-Based Filtering', 'Collaborative Filtering', 'Matrix Factorization (SVD)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Time-Series Forecasting', ARRAY['Stationarity & Autocorrelation', 'ARIMA & SARIMA', 'Prophet & Feature-Based Forecasting'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Explainable AI (XAI)', ARRAY['SHAP Values', 'LIME', 'Model Calibration & Fairness'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI602', 'Natural Language Processing', 'NLP', 3, 'AKTU', 'Text preprocessing, N-grams, word embeddings, sequence labeling, attention & transformers.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Text Processing & Morphology', ARRAY['Tokenization, Stemming & Lemmatization', 'Regex & Edit Distance', 'POS Tagging'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Language Modeling & N-Grams', ARRAY['N-Gram Models', 'Smoothing (Laplace, Kneser-Ney)', 'Perplexity Evaluation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Vector Semantics & Embeddings', ARRAY['TF-IDF', 'Word2Vec (CBOW & Skip-Gram)', 'GloVe & FastText'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Sequence Modeling & Parsing', ARRAY['Named Entity Recognition (NER)', 'Seq2Seq Models', 'Bahdanau & Luong Attention'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Transformers & Modern NLP', ARRAY['Self-Attention Mechanism', 'BERT & GPT Architectures', 'Sentiment Analysis & QA'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 6 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BCS603', 'Computer Networks', 'CN', 4, 'AKTU', 'OSI/TCP-IP, data link, IP subnetting, routing protocols, TCP/UDP & security.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'OSI & Physical Layer', ARRAY['OSI vs TCP/IP', 'Switching & Multiplexing'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Data Link Layer', ARRAY['CRC & Sliding Window', 'Ethernet & Wi-Fi'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Network Layer', ARRAY['Subnetting & IPv6', 'Routing (OSPF, BGP)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Transport Layer', ARRAY['TCP & UDP', 'Congestion Control'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Application Layer', ARRAY['DNS, HTTP/HTTPS', 'TLS & Firewalls'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 7 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI701', 'Deep Learning & Neural Networks', 'Deep Learning', 3, 'AKTU', 'MLPs, backpropagation, CNNs, RNN/LSTM, autoencoders, GANs & transformers (AKTU BAI701).')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Neural Networks & Optimization', ARRAY['Perceptron & MLP', 'ReLU, GELU & Softmax', 'Backpropagation', 'SGD, Momentum & Adam Optimizer'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Convolutional Neural Networks (CNNs)', ARRAY['Convolution, Stride & Padding', 'Pooling Layers', 'LeNet, VGG, ResNet & BatchNorm'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Sequence Models: RNN, LSTM & GRU', ARRAY['Vanishing Gradients', 'LSTM Gates', 'GRU & Bidirectional RNNs'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Autoencoders & Generative Models', ARRAY['Sparse & Variational Autoencoders (VAE)', 'GAN Architecture & Loss', 'Diffusion Models Intro'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Transformers & Deployment', ARRAY['Multi-Head Self-Attention', 'Regularization (Dropout, Weight Decay)', 'Transfer Learning & ONNX Deployment'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 7 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI702', 'Computer Vision & Image Processing', 'Computer Vision', 3, 'AKTU', 'Image filtering, edge detection, feature descriptors, object detection & segmentation.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Image Formation & Filtering', ARRAY['Sampling & Quantization', 'Spatial Filtering & Gaussian Blur', 'Histogram Equalization'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Edges, Corners & Features', ARRAY['Sobel & Canny Edge Detection', 'Harris Corner Detector', 'SIFT & ORB Descriptors'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Camera Geometry & Stereo Vision', ARRAY['Homography', 'Epipolar Geometry', '3D Reconstruction Basics'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Object Detection & Segmentation', ARRAY['R-CNN Family', 'YOLO & SSD', 'U-Net & Semantic Segmentation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Vision Transformers & Video Analysis', ARRAY['ViT Architecture', 'CLIP Multimodal Vision', 'Optical Flow & Tracking'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 7 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI703', 'Generative AI & Large Language Models', 'GenAI & LLMs', 3, 'AKTU', 'Foundation models, prompt engineering, RAG, fine-tuning (LoRA) & AI agents.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Foundations of Generative AI', ARRAY['Discriminative vs Generative', 'Scaling Laws', 'Tokenization (BPE)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Large Language Model Architectures', ARRAY['Decoder-Only Transformers', 'KV Caching & RoPE', 'Mixture of Experts (MoE)'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Prompt Engineering & Reasoning', ARRAY['Zero/Few-Shot Prompting', 'Chain-of-Thought', 'Tool Calling & Structured Output'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Retrieval-Augmented Generation (RAG)', ARRAY['Vector Embeddings & Databases', 'Chunking & Hybrid Search', 'Reranking & Evaluation'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Fine-Tuning, Alignment & Safety', ARRAY['LoRA & QLoRA', 'RLHF & DPO', 'Hallucination Mitigation & Guardrails'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 8 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI801', 'MLOps & Scalable AI Systems', 'MLOps', 3, 'AKTU', 'ML pipelines, experiment tracking, feature stores, model serving & drift monitoring.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'ML System Design & Lifecycle', ARRAY['MLOps Maturity Levels', 'Data Versioning (DVC)', 'Reproducibility'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Experiment Tracking & Feature Stores', ARRAY['MLflow & Weights & Biases', 'Online vs Offline Feature Stores', 'Automated Pipelines'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Model Packaging & Serving', ARRAY['FastAPI & BentoML', 'Quantization & Distillation', 'vLLM & GPU Batching'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'CI/CD/CT for Machine Learning', ARRAY['Automated Model Validation', 'Canary & Shadow Deployments', 'Kubernetes for ML'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'Monitoring & Governance', ARRAY['Data & Concept Drift', 'Latency/Throughput SLAs', 'Model Cards & Auditability'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

  SELECT id INTO b_id FROM public.branches WHERE code = 'CSE-AIML' LIMIT 1;
  SELECT id INTO s_id FROM public.semesters WHERE semester_number = 8 LIMIT 1;
  IF b_id IS NOT NULL AND s_id IS NOT NULL THEN
    INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description)
    VALUES (b_id, s_id, 'BAI802', 'Reinforcement Learning & AI Ethics', 'RL & Ethics', 3, 'AKTU', 'MDPs, Bellman equations, Q-learning, policy gradients & responsible AI governance.')
    ON CONFLICT (branch_id, semester_id, code) DO UPDATE SET name = EXCLUDED.name, short_name = EXCLUDED.short_name, credits = EXCLUDED.credits, description = EXCLUDED.description
    RETURNING id INTO sub_id;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 1, 'Markov Decision Processes', ARRAY['Agent-Environment Loop', 'Value Functions', 'Bellman Optimality Equations'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 2, 'Tabular RL Methods', ARRAY['Dynamic Programming', 'Monte Carlo Methods', 'TD(0), SARSA & Q-Learning'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 3, 'Deep Reinforcement Learning', ARRAY['Deep Q-Networks (DQN)', 'Experience Replay', 'Policy Gradients & PPO'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 4, 'Fairness, Bias & Transparency', ARRAY['Algorithmic Bias Auditing', 'Differential Privacy', 'Interpretability'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES (sub_id, 5, 'AI Safety & Regulation', ARRAY['Alignment Risks', 'EU AI Act & India Digital Governance', 'Human-in-the-Loop Systems'], 8) ON CONFLICT (subject_id, unit_number) DO UPDATE SET title = EXCLUDED.title, topics = EXCLUDED.topics, lecture_hours = EXCLUDED.lecture_hours;
  END IF;

END $$;
