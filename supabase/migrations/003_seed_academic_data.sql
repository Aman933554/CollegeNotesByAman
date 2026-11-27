-- ============================================================================
-- STUDYVERSE Seed Migration 003: Roles, Branches, Years, Semesters, Subjects & Units
-- ============================================================================

-- 1. Roles
INSERT INTO public.roles (name, description, permissions) VALUES
  ('student', 'B.Tech Student with read, download, bookmark, rating, and AI study access', '["resources:read","resources:download","bookmarks:write","ai:use","reports:create"]'::jsonb),
  ('contributor', 'Verified Content Contributor who can submit Notes, PYQs, and Assignments for approval', '["resources:read","resources:download","resources:upload","bookmarks:write","ai:use"]'::jsonb),
  ('admin', 'Platform Administrator with full academic, user, moderation, and analytics control', '["*"]'::jsonb)
ON CONFLICT (name) DO NOTHING;

-- 2. Branches
INSERT INTO public.branches (code, name, short_name, description, icon, display_order) VALUES
  ('CSE', 'B.Tech Computer Science & Engineering', 'B.Tech CSE', 'Core Computer Science covering DSA, OS, DBMS, Computer Networks, Compiler Design, Cloud, and Software Engineering.', 'Code2', 1),
  ('CSE-AIML', 'B.Tech CSE (Artificial Intelligence & Machine Learning)', 'CSE (AI & ML)', 'Specialized CS track covering Core CS plus Machine Learning, Deep Learning, NLP, Computer Vision, and Generative AI.', 'BrainCircuit', 2)
ON CONFLICT (code) DO NOTHING;

-- 3. Academic Years
INSERT INTO public.academic_years (year_number, name, description) VALUES
  (1, '1st Year', 'Engineering Foundations, Programming in C, Mathematics, Physics & Basic Electrical/Electronics'),
  (2, '2nd Year', 'Core Computer Science Foundations: Data Structures, Discrete Math, COA, OS & DBMS'),
  (3, '3rd Year', 'Advanced Systems, Algorithms, Computer Networks, Machine Learning & Software Engineering'),
  (4, '4th Year', 'Specialization Electives, Deep Learning, Cloud Computing, Major Project & Placement Prep')
ON CONFLICT (year_number) DO NOTHING;

-- 4. Semesters
DO $$
DECLARE
  y1 UUID; y2 UUID; y3 UUID; y4 UUID;
BEGIN
  SELECT id INTO y1 FROM public.academic_years WHERE year_number = 1;
  SELECT id INTO y2 FROM public.academic_years WHERE year_number = 2;
  SELECT id INTO y3 FROM public.academic_years WHERE year_number = 3;
  SELECT id INTO y4 FROM public.academic_years WHERE year_number = 4;

  INSERT INTO public.semesters (academic_year_id, semester_number, name, term_type) VALUES
    (y1, 1, 'Semester 1', 'odd'),
    (y1, 2, 'Semester 2', 'even'),
    (y2, 3, 'Semester 3', 'odd'),
    (y2, 4, 'Semester 4', 'even'),
    (y3, 5, 'Semester 5', 'odd'),
    (y3, 6, 'Semester 6', 'even'),
    (y4, 7, 'Semester 7', 'odd'),
    (y4, 8, 'Semester 8', 'even')
  ON CONFLICT (semester_number) DO NOTHING;
END $$;

-- 5. Resource Categories
INSERT INTO public.resource_categories (slug, name, group_type, description, icon, display_order) VALUES
  ('notes', 'Subject Notes', 'notes', 'Unit-wise handwritten & typed lecture notes', 'BookOpen', 1),
  ('pyq', 'Previous Year Question Papers', 'pyq', 'Mid-sem & End-sem university question papers', 'FileQuestion', 2),
  ('assignment', 'Assignments & Solutions', 'assignments', 'Coursework assignments and solved problem sets', 'ClipboardList', 3),
  ('lab-manual', 'Lab Manuals', 'practicals', 'Official laboratory manuals and experiment guides', 'FlaskConical', 4),
  ('practical-file', 'Practical Files', 'practicals', 'Completed practical files with outputs', 'FileCode2', 5),
  ('viva', 'Viva Questions', 'practicals', 'Frequently asked practical viva questions & answers', 'MessageSquareQuote', 6),
  ('lab-program', 'Lab Programs', 'practicals', 'Source code and lab experiment programs', 'Terminal', 7),
  ('project-report', 'Project Reports', 'practicals', 'Mini-project & major project documentation', 'FolderKanban', 8),
  ('previous-lab-paper', 'Previous Lab Papers', 'practicals', 'Previous semester practical exam questions', 'ScrollText', 9),
  ('syllabus', 'Syllabus PDF', 'syllabus', 'Official university subject syllabus & unit breakdown', 'ListChecks', 10),
  ('book', 'Reference Books', 'books', 'Recommended textbooks & quick reference sheets', 'Library', 11)
ON CONFLICT (slug) DO NOTHING;

-- 6. Seed AKTU-aligned Subjects for both CSE and CSE (AI & ML) across all 8 Semesters + Sample Units
DO $$
DECLARE
  b_cse UUID;
  b_aiml UUID;
  s1 UUID; s2 UUID; s3 UUID; s4 UUID; s5 UUID; s6 UUID; s7 UUID; s8 UUID;
  sub_id UUID;
BEGIN
  SELECT id INTO b_cse FROM public.branches WHERE code = 'CSE';
  SELECT id INTO b_aiml FROM public.branches WHERE code = 'CSE-AIML';
  SELECT id INTO s1 FROM public.semesters WHERE semester_number = 1;
  SELECT id INTO s2 FROM public.semesters WHERE semester_number = 2;
  SELECT id INTO s3 FROM public.semesters WHERE semester_number = 3;
  SELECT id INTO s4 FROM public.semesters WHERE semester_number = 4;
  SELECT id INTO s5 FROM public.semesters WHERE semester_number = 5;
  SELECT id INTO s6 FROM public.semesters WHERE semester_number = 6;
  SELECT id INTO s7 FROM public.semesters WHERE semester_number = 7;
  SELECT id INTO s8 FROM public.semesters WHERE semester_number = 8;

  -- CSE Subjects (Sem 1-8)
  INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description) VALUES
    (b_cse, s1, 'BAS103', 'Engineering Mathematics-I', 'Maths-I', 4, 'AKTU', 'Matrices, Differential Calculus, Multivariable Calculus, and Vector Calculus.'),
    (b_cse, s1, 'BAS101', 'Engineering Physics', 'Physics', 4, 'AKTU', 'Relativistic Mechanics, Electromagnetic Field Theory, Quantum Mechanics, and Fiber Optics.'),
    (b_cse, s1, 'BCS101', 'Programming for Problem Solving', 'C Programming', 3, 'AKTU', 'Algorithms, Flowcharts, C fundamentals, Arrays, Pointers, Structures, and File Handling.'),
    (b_cse, s2, 'BAS203', 'Engineering Mathematics-II', 'Maths-II', 4, 'AKTU', 'Differential Equations, Laplace Transform, Sequence & Series, and Complex Variables.'),
    (b_cse, s2, 'BEE201', 'Fundamentals of Electrical Engineering', 'BEE', 3, 'AKTU', 'DC Circuits, AC Circuits, Transformers, and Electrical Machines.'),
    (b_cse, s2, 'BAS202', 'Engineering Chemistry', 'Chemistry', 4, 'AKTU', 'Atomic & Molecular Structure, Spectroscopy, Electrochemistry, Polymers & Nanomaterials.'),
    (b_cse, s3, 'BCS301', 'Data Structures', 'DSA', 4, 'AKTU', 'Arrays, Linked Lists, Stacks, Queues, Trees, Graphs, Searching, Sorting & Hashing.'),
    (b_cse, s3, 'BCS302', 'Computer Organization and Architecture', 'COA', 4, 'AKTU', 'ALU design, Control Unit, Pipelining, Memory Hierarchy, and I/O Organization.'),
    (b_cse, s3, 'BCS303', 'Discrete Structures & Theory of Logic', 'DSTL', 3, 'AKTU', 'Set Theory, Relations, Posets, Lattices, Boolean Algebra, Propositional Logic & Graph Theory.'),
    (b_cse, s4, 'BCS401', 'Operating Systems', 'OS', 4, 'AKTU', 'Process Management, CPU Scheduling, Synchronization, Deadlocks, Memory & File Systems.'),
    (b_cse, s4, 'BCS402', 'Theory of Automata and Formal Languages', 'TAFL', 4, 'AKTU', 'DFA, NFA, Regular Expressions, Context-Free Grammars, PDA & Turing Machines.'),
    (b_cse, s4, 'BCS403', 'Object Oriented Programming with Java', 'OOP Java', 3, 'AKTU', 'OOP principles, Inheritance, Interfaces, Exception Handling, Multithreading & Java Collections.'),
    (b_cse, s5, 'BCS501', 'Database Management System', 'DBMS', 4, 'AKTU', 'ER Model, Relational Algebra, SQL, Normalization, Transactions, Concurrency & Recovery.'),
    (b_cse, s5, 'BCS502', 'Web Technology', 'Web Tech', 3, 'AKTU', 'HTML5, CSS3, JavaScript, XML, Servlets, JSP, JDBC & Spring Basics.'),
    (b_cse, s5, 'BCS503', 'Design and Analysis of Algorithms', 'DAA', 4, 'AKTU', 'Asymptotic Analysis, Divide & Conquer, Greedy, Dynamic Programming, Backtracking & NP-Completeness.'),
    (b_cse, s6, 'BCS601', 'Software Engineering', 'SE', 4, 'AKTU', 'SDLC, Agile, SRS, Architecture Design, Testing Strategies & Software Quality.'),
    (b_cse, s6, 'BCS602', 'Compiler Design', 'CD', 4, 'AKTU', 'Lexical Analysis, Parsing (LL/LR), Syntax Directed Translation, Code Optimization.'),
    (b_cse, s6, 'BCS603', 'Computer Networks', 'CN', 4, 'AKTU', 'OSI/TCP-IP Models, Data Link, Routing, TCP/UDP, Congestion Control & Application Layer.'),
    (b_cse, s7, 'BCS701', 'Artificial Intelligence', 'AI', 3, 'AKTU', 'Search Strategies, Knowledge Representation, First-Order Logic, Planning & Probabilistic Reasoning.'),
    (b_cse, s7, 'BCS702', 'Cloud Computing', 'Cloud', 3, 'AKTU', 'Virtualization, IaaS/PaaS/SaaS, Cloud Security, Containers & Distributed Storage.'),
    (b_cse, s8, 'BCS801', 'Distributed Systems & Big Data', 'Distributed Systems', 3, 'AKTU', 'Distributed Consensus, MapReduce, Spark, CAP Theorem & Fault Tolerance.')
  ON CONFLICT (branch_id, semester_id, code) DO NOTHING;

  -- CSE (AI & ML) Subjects (Sem 1-8)
  INSERT INTO public.subjects (branch_id, semester_id, code, name, short_name, credits, university, description) VALUES
    (b_aiml, s1, 'BAS103', 'Engineering Mathematics-I', 'Maths-I', 4, 'AKTU', 'Matrices, Differential Calculus, Multivariable Calculus, and Vector Calculus.'),
    (b_aiml, s1, 'BCS101', 'Programming for Problem Solving', 'C Programming', 3, 'AKTU', 'Algorithms, C programming fundamentals, Arrays, Pointers, and File Handling.'),
    (b_aiml, s2, 'BAS203', 'Engineering Mathematics-II', 'Maths-II', 4, 'AKTU', 'Differential Equations, Laplace Transform, Probability & Complex Variables.'),
    (b_aiml, s2, 'BAI201', 'Python for Data Science', 'Python DS', 3, 'AKTU', 'Python fundamentals, NumPy, Pandas, Matplotlib, and Data Preprocessing.'),
    (b_aiml, s3, 'BCS301', 'Data Structures', 'DSA', 4, 'AKTU', 'Arrays, Linked Lists, Trees, Graphs, Searching, Sorting & Hashing.'),
    (b_aiml, s3, 'BCS303', 'Discrete Structures & Theory of Logic', 'DSTL', 3, 'AKTU', 'Logic, Relations, Combinatorics, Graph Theory & Algebraic Structures.'),
    (b_aiml, s3, 'BAI301', 'Foundations of Artificial Intelligence', 'AI Foundations', 4, 'AKTU', 'Intelligent Agents, Heuristic Search, Adversarial Search, CSP & Logic.'),
    (b_aiml, s4, 'BCS401', 'Operating Systems', 'OS', 4, 'AKTU', 'Processes, Threads, Scheduling, Synchronization & Virtual Memory.'),
    (b_aiml, s4, 'BAI401', 'Statistics & Probability for Machine Learning', 'Stats for ML', 4, 'AKTU', 'Distributions, Hypothesis Testing, Bayesian Inference, Regression & PCA.'),
    (b_aiml, s5, 'BCS501', 'Database Management System', 'DBMS', 4, 'AKTU', 'Relational Model, SQL, Normalization, Transactions & NoSQL overview.'),
    (b_aiml, s5, 'BAI501', 'Machine Learning', 'ML', 4, 'AKTU', 'Supervised/Unsupervised Learning, Linear/Logistic Regression, SVM, Decision Trees, Ensembles.'),
    (b_aiml, s5, 'BCS503', 'Design and Analysis of Algorithms', 'DAA', 4, 'AKTU', 'Divide & Conquer, Greedy, DP, Graph Algorithms & NP-Completeness.'),
    (b_aiml, s6, 'BAI601', 'Deep Learning & Neural Networks', 'Deep Learning', 4, 'AKTU', 'Perceptrons, Backpropagation, CNNs, RNNs, LSTMs, Transformers & Regularization.'),
    (b_aiml, s6, 'BAI602', 'Natural Language Processing', 'NLP', 3, 'AKTU', 'Tokenization, Embeddings, Language Models, Attention & Sequence Labeling.'),
    (b_aiml, s6, 'BCS603', 'Computer Networks', 'CN', 4, 'AKTU', 'Network Layers, Routing Algorithms, Transport Protocols & Network Security.'),
    (b_aiml, s7, 'BAI701', 'Computer Vision', 'CV', 3, 'AKTU', 'Image Filtering, Edge Detection, Object Detection, Segmentation & Vision Transformers.'),
    (b_aiml, s7, 'BAI702', 'Generative AI & LLMs', 'GenAI', 3, 'AKTU', 'Large Language Models, Prompt Engineering, RAG, Diffusion Models & RLHF.'),
    (b_aiml, s8, 'BAI801', 'MLOps & Scalable AI Systems', 'MLOps', 3, 'AKTU', 'Model Deployment, Feature Stores, Drift Monitoring, CI/CD for ML & Inference Optimization.')
  ON CONFLICT (branch_id, semester_id, code) DO NOTHING;

  -- Seed Units for Key Subjects (DSA, DBMS, OS, ML, DL)
  SELECT id INTO sub_id FROM public.subjects WHERE branch_id = b_cse AND code = 'BCS301' LIMIT 1;
  IF sub_id IS NOT NULL THEN
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES
      (sub_id, 1, 'Introduction, Arrays & Linked Lists', ARRAY['Asymptotic Notations', 'Time & Space Complexity', '1D/2D Arrays', 'Singly Linked List', 'Doubly & Circular Linked List'], 8),
      (sub_id, 2, 'Stacks, Queues & Recursion', ARRAY['Stack ADT', 'Infix to Postfix', 'Recursion & Tail Recursion', 'Circular Queue', 'Priority Queue & Deque'], 8),
      (sub_id, 3, 'Searching, Sorting & Hashing', ARRAY['Binary Search', 'Merge Sort', 'Quick Sort', 'Heap Sort', 'Hash Functions & Collision Resolution'], 8),
      (sub_id, 4, 'Trees & Balanced Search Trees', ARRAY['Binary Tree Traversals', 'Binary Search Tree', 'AVL Trees', 'B-Trees & B+ Trees', 'Threaded Binary Trees'], 10),
      (sub_id, 5, 'Graphs & Graph Algorithms', ARRAY['BFS & DFS', 'Minimum Spanning Tree (Prim & Kruskal)', 'Dijkstra Shortest Path', 'Topological Sort', 'Warshall Algorithm'], 8)
    ON CONFLICT (subject_id, unit_number) DO NOTHING;
  END IF;

  SELECT id INTO sub_id FROM public.subjects WHERE branch_id = b_cse AND code = 'BCS501' LIMIT 1;
  IF sub_id IS NOT NULL THEN
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES
      (sub_id, 1, 'Database System Concepts & ER Modeling', ARRAY['Three-Schema Architecture', 'Data Independence', 'ER & EER Diagrams', 'Keys & Constraints'], 8),
      (sub_id, 2, 'Relational Model & SQL', ARRAY['Relational Algebra', 'Tuple Relational Calculus', 'SQL DDL/DML', 'Joins, Views & Triggers'], 9),
      (sub_id, 3, 'Database Design & Normalization', ARRAY['Functional Dependencies', 'Closure & Canonical Cover', '1NF, 2NF, 3NF, BCNF', 'Lossless & Dependency Preserving Decomposition'], 9),
      (sub_id, 4, 'Transaction Processing', ARRAY['ACID Properties', 'Serializability', 'Conflict & View Equivalence', 'Recoverability'], 8),
      (sub_id, 5, 'Concurrency Control & Recovery', ARRAY['Two-Phase Locking (2PL)', 'Timestamp Ordering', 'Deadlock Handling', 'Log-Based Recovery'], 8)
    ON CONFLICT (subject_id, unit_number) DO NOTHING;
  END IF;

  SELECT id INTO sub_id FROM public.subjects WHERE branch_id = b_aiml AND code = 'BAI501' LIMIT 1;
  IF sub_id IS NOT NULL THEN
    INSERT INTO public.units (subject_id, unit_number, title, topics, lecture_hours) VALUES
      (sub_id, 1, 'Introduction to Machine Learning', ARRAY['Supervised vs Unsupervised', 'Bias-Variance Tradeoff', 'Gradient Descent', 'Cross-Validation'], 8),
      (sub_id, 2, 'Regression & Classification', ARRAY['Linear & Ridge Regression', 'Logistic Regression', 'Naive Bayes', 'k-NN'], 8),
      (sub_id, 3, 'Support Vector Machines & Decision Trees', ARRAY['Maximum Margin Classifier', 'Kernel Trick', 'ID3 & CART', 'Gini & Entropy'], 9),
      (sub_id, 4, 'Ensemble Learning & Dimensionality Reduction', ARRAY['Bagging & Random Forest', 'AdaBoost & Gradient Boosting', 'PCA & LDA'], 8),
      (sub_id, 5, 'Clustering & Reinforcement Learning Basics', ARRAY['K-Means', 'Hierarchical Clustering', 'DBSCAN', 'Markov Decision Process & Q-Learning'], 8)
    ON CONFLICT (subject_id, unit_number) DO NOTHING;
  END IF;
END $$;
