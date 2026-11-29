import { Subject, PlatformPlan } from '../types/waza';

export const SUBJECTS: Subject[] = [
  {
    id: 'mathematics',
    name: 'Mathematics',
    hasFullLessons: true,
    description: 'Core CBE curriculum covering Numbers, Algebra, Geometry, and Measurements with interactive AI whiteboard and full lessons.',
    icon: 'Calculator',
  },
  {
    id: 'pre_technical',
    name: 'Pre-Technical Studies',
    hasFullLessons: true,
    description: 'KICD-aligned practical technical literacy, drawing instruments, pencil grading, workshop tools, metallic & non-metallic materials, safety, and energy resources.',
    icon: 'Wrench',
  },
  {
    id: 'integrated_science',
    name: 'Integrated Science',
    hasFullLessons: true,
    description: 'KICD-aligned scientific investigations, laboratory safety, living things & cells, mixtures & separation methods, force, and fluid pressure.',
    icon: 'FlaskConical',
  },
];

export const INITIAL_PLANS: PlatformPlan[] = [
  {
    id: 'plan-math-weekly',
    name: 'Weekly Mathematics Pass',
    description: '7-day unlimited access to Grade 7-9 Mathematics interactive lessons and AI tutoring drills.',
    price: 600,
    currency: 'KSh',
    billingInterval: 'weekly',
    subjectAccess: 'mathematics_only',
    entitlements: ['Grade 7-9 Math Drills', 'AI Teacher Voice', 'Weekly Quizzes'],
    isActive: true,
  },
  {
    id: 'plan-math-monthly',
    name: 'Monthly Mathematics Master',
    description: '30-day comprehensive access to all Mathematics curriculum strands, whiteboard videos, and assessment milestones.',
    price: 2050,
    currency: 'KSh',
    billingInterval: 'monthly',
    subjectAccess: 'mathematics_only',
    entitlements: ['Full Math Curriculum', 'Whiteboard Solver', 'Milestone Assessments'],
    isActive: true,
  },
  {
    id: 'plan-full-cbe-monthly',
    name: 'Monthly Full CBE Package (All 3 Subjects)',
    description: '30-day complete access to Mathematics, Pre-Technical Studies, and Integrated Science with full KICD curriculum alignment.',
    price: 3500,
    currency: 'KSh',
    billingInterval: 'monthly',
    subjectAccess: 'all_subjects',
    entitlements: ['Mathematics', 'Pre-Technical Studies', 'Integrated Science', 'Full CBE Portfolio'],
    isActive: true,
  },
];
