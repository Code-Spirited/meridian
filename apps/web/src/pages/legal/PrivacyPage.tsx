import { CONTACT_EMAIL, LegalPage, Section } from './LegalPage';

/**
 * What Meridian collects and why. Every statement here describes what the code actually
 * does; when a feature changes how data is used, this page must change with it.
 */
export function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <>
          This policy explains what information Meridian collects when you use the website, why we
          need it, who helps us run the service, and the choices you have. We collect only what the
          service needs, we never sell your information, and we don’t show ads.
        </>
      }
    >
      <Section title="Information you give us">
        <ul>
          <li>
            <strong>Account details:</strong> your name and email address. If you sign up with a
            password, we store only a secure, one-way hash of it, never the password itself.
          </li>
          <li>
            <strong>Sign-in with Google:</strong> if you choose “Continue with Google”, Google
            shares your name, email address and a Google account ID with us. We never see your
            Google password.
          </li>
          <li>
            <strong>Profile (optional):</strong> a headline, a short bio and a photo, if you add
            them.
          </li>
          <li>
            <strong>What you write on Meridian:</strong> notes, questions and answers under lessons,
            course reviews, and messages you send to the AI tutor.
          </li>
          <li>
            <strong>Courses you create</strong>, if you teach on Meridian.
          </li>
        </ul>
      </Section>

      <Section title="Information created as you learn">
        <p>
          Courses you enrol in or buy, lessons you complete, quiz answers and scores, your learning
          streak and time spent, your wishlist, certificates you earn, and notifications. We use
          this to save your progress, show your dashboard and issue certificates.
        </p>
      </Section>

      <Section title="Payments">
        <p>
          Payments are processed by <strong>Razorpay</strong>. You enter your card, UPI or bank
          details in Razorpay’s secure checkout, and they never reach Meridian. We keep a record of
          each order: the course, the amount, the date and its status, plus Razorpay’s order and
          payment references.
        </p>
      </Section>

      <Section title="Cookies and similar technology">
        <p>
          We use only the cookies the service needs: two cookies that keep you signed in, and
          short-lived cookies that protect the “Continue with Google” sign-in. Your light or dark
          theme choice is saved in your browser. We use no advertising or tracking cookies.
        </p>
        <p>
          Some lessons include YouTube videos, shown through YouTube’s privacy-enhanced mode.
          YouTube may set its own cookies when you press play; its use of them is covered by
          Google’s privacy policy.
        </p>
      </Section>

      <Section title="Services that help us run Meridian">
        <p>We share information only with the services needed to run the website:</p>
        <ul>
          <li>
            <strong>Render</strong> hosts the website and its server.
          </li>
          <li>
            <strong>MongoDB Atlas</strong> stores the database (account and learning data).
          </li>
          <li>
            <strong>Backblaze B2</strong> stores uploaded files such as profile photos, course
            images and videos.
          </li>
          <li>
            <strong>Brevo</strong> sends account emails, such as email confirmation and password
            reset.
          </li>
          <li>
            <strong>Razorpay</strong> processes payments.
          </li>
          <li>
            <strong>Google</strong> provides “Continue with Google” sign-in, and its Gemini service
            may answer AI tutor questions.
          </li>
          <li>
            <strong>Groq</strong> may answer AI tutor questions. Your question and the text of the
            lesson you are studying are sent to generate the answer.
          </li>
        </ul>
        <p>
          These services may store data outside your country. We may also disclose information if
          the law requires it.
        </p>
      </Section>

      <Section title="What others can see">
        <p>
          Your name, profile photo and headline appear next to reviews, questions and answers you
          post. Certificates have a public page with your name, the course and the date, so anyone
          you share the link with can check it. Your notes and your progress are private.
        </p>
      </Section>

      <Section title="How long we keep information">
        <p>
          We keep your information while your account exists. You can delete your account at any
          time in <strong>Settings → Account &amp; security</strong>. That removes your account,
          profile photo, learning progress, notes, reviews, wishlist, notifications and
          certificates. Questions and answers you posted under lessons stay, without your name, so
          the discussion still makes sense for others. Order records are kept without your name
          where tax and accounting law requires. If you signed up with Google, first set a password
          with “Forgot password”; deleting an account asks for it.
        </p>
      </Section>

      <Section title="Your choices and rights">
        <ul>
          <li>Update your name and profile at any time in Settings.</li>
          <li>Delete your account and personal data in Settings.</li>
          <li>
            Ask us for a copy of your information, or to correct or delete it, by writing to{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-accent-text">
              {CONTACT_EMAIL}
            </a>
            .
          </li>
        </ul>
      </Section>

      <Section title="Security">
        <p>
          The website uses encrypted connections (HTTPS), passwords are stored only as secure
          hashes, and sign-in cookies can’t be read by scripts on the page. No system is perfectly
          secure, but we work to protect your information.
        </p>
      </Section>

      <Section title="Children">
        <p>
          Meridian is not intended for children under 13. If you are under the age of majority where
          you live, please use Meridian with a parent or guardian’s permission.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>
          If we change how we use information, we will update this page and the date at the top.
        </p>
      </Section>
    </LegalPage>
  );
}
