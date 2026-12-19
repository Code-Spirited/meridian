import { Link } from 'react-router';
import { CONTACT_EMAIL, LegalPage, Section } from './LegalPage';

/** The rules for using Meridian, in plain words. */
export function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <>
          These terms are the agreement between you and Meridian when you use the website. Please
          read them; by creating an account or using Meridian, you accept them. How we handle your
          information is explained in our{' '}
          <Link to="/privacy" className="font-semibold text-accent-text">
            Privacy Policy
          </Link>
          .
        </>
      }
    >
      <Section title="Your account">
        <ul>
          <li>Give accurate details, and keep your password and sign-in secure.</li>
          <li>You are responsible for what happens under your account.</li>
          <li>You must be at least 13 years old to create an account.</li>
          <li>You can delete your account at any time in Settings.</li>
        </ul>
      </Section>

      <Section title="Learning on Meridian">
        <p>
          When you enrol in a free course or buy a paid one, you may use it for your own personal,
          non-commercial learning, for as long as the course stays available on Meridian. You may
          not copy, share, resell or publish course content elsewhere.
        </p>
        <p>
          Certificates confirm that you completed every lesson of a course on Meridian. They are not
          academic degrees or professional qualifications.
        </p>
      </Section>

      <Section title="Paid courses">
        <ul>
          <li>Prices are shown in Indian rupees (₹), and you pay once for each course.</li>
          <li>Payments are processed securely by Razorpay.</li>
          <li>Many paid courses offer free preview lessons, so you can try them before you buy.</li>
          <li>
            If something goes wrong with a purchase, write to{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-accent-text">
              {CONTACT_EMAIL}
            </a>{' '}
            and we will look at it. If a payment is refunded, access to that course ends.
          </li>
        </ul>
      </Section>

      <Section title="Things you post">
        <p>
          You keep ownership of the notes, questions, answers and reviews you write. By posting them
          where others can see them, you allow Meridian to show them on the website. Please be
          respectful: no harassment, hate, spam, illegal content, or content you don’t have the
          right to share. We may remove content or suspend accounts that break these rules.
        </p>
      </Section>

      <Section title="Teaching on Meridian">
        <p>
          Instructors keep ownership of their courses and confirm they have the rights to everything
          in them, including any videos they link to. By publishing, instructors allow Meridian to
          host, show and deliver the course to learners. Every course is reviewed before it goes
          live, and we may decline or remove a course.
        </p>
      </Section>

      <Section title="The AI tutor">
        <p>
          The AI tutor answers questions using the lesson you are studying. Its answers are
          generated automatically and can be wrong, so check important facts against the lesson.
        </p>
      </Section>

      <Section title="The service">
        <p>
          We work to keep Meridian available and accurate, but the service is provided “as is”. We
          may change, add or remove features and courses. To the extent the law allows, Meridian is
          not liable for indirect losses arising from your use of the service. Nothing in these
          terms limits rights you have under consumer protection law.
        </p>
      </Section>

      <Section title="Changes and governing law">
        <p>
          We may update these terms; the date at the top shows the latest version. These terms are
          governed by the laws of India.
        </p>
      </Section>
    </LegalPage>
  );
}
