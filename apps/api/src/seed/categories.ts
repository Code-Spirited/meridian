import type { CategoryColor } from '@meridian/shared';

export const seedCategories: {
  slug: string;
  name: string;
  description: string;
  color: CategoryColor;
  icon: string;
}[] = [
  {
    slug: 'web-development',
    name: 'Web Development',
    description: 'How the web works and how to build for it.',
    color: 'sky',
    icon: 'code',
  },
  {
    slug: 'design',
    name: 'Design',
    description: 'Visual, product and interface design.',
    color: 'rose',
    icon: 'pen-tool',
  },
  {
    slug: 'data-and-ai',
    name: 'Data & AI',
    description: 'Working with data, analysis and machine learning.',
    color: 'lavender',
    icon: 'brain',
  },
  {
    slug: 'business',
    name: 'Business',
    description: 'Management, entrepreneurship and strategy.',
    color: 'amber',
    icon: 'briefcase',
  },
  {
    slug: 'communication',
    name: 'Communication',
    description: 'Writing, speaking and working with others.',
    color: 'teal',
    icon: 'message-circle',
  },
  {
    slug: 'personal-growth',
    name: 'Personal Growth',
    description: 'Learning, habits and productivity.',
    color: 'sage',
    icon: 'sprout',
  },
];
