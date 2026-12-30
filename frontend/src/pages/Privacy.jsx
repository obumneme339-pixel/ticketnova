import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { SUPPORT_EMAIL } from '../config/support';

export default function Privacy() {
  return (
    <div className="trust-page">
      <Seo
        title="Privacy Policy | TicketNova"
        description="Learn what personal information TicketNova collects and how it is used."
      />

      <section className="trust-hero">
        <div className="trust-hero-content">
          <span className="badge">Legal</span>
          <h1>Privacy Policy</h1>
          <p>
            Last updated:{' '}
            {new Date().toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
      </section>

      <div className="container trust-content">
        <div className="legal-content">
          <h2>1. Information We Collect</h2>
          <p>
            When you create an account or make a booking on TicketNova, we
            collect your name, email address, and details about the event and
            tickets you reserved. We also store a hashed version of your
            password.
          </p>

          <h2>2. How We Use Your Information</h2>
          <p>
            We use your information to create and manage your account, process
            bookings, deliver tickets, provide customer support, and send
            important service updates about your bookings.
          </p>

          <h2>3. Payment Information</h2>
          <p>
            TicketNova does not store or process raw card details. Payment is
            completed through a separate agreed channel with our support team,
            or through a secure authorised payment provider when enabled.
          </p>

          <h2>4. Data Sharing</h2>
          <p>
            We share limited booking information with our support team to help
            verify payments and deliver tickets. We do not sell your data to
            third parties.
          </p>

          <h2>5. Cookies &amp; Local Storage</h2>
          <p>
            We use browser local storage for essential session management
            (staying logged in) and preferences such as your chosen language.
          </p>

          <h2>6. Your Rights</h2>
          <p>
            You can update your name and password from your account at any
            time. To request deletion of your account and data, contact us at{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>

          <h2>7. Security</h2>
          <p>
            We take reasonable steps to protect your data, including encrypted
            passwords and secure connections. No online service can be 100%
            secure, so keep your password private.
          </p>

          <h2>8. Contact</h2>
          <p>
            For privacy questions or requests, contact{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </div>

        <div className="trust-helper-box">
          <p>
            <strong>Note:</strong> This is a general template. Please have a
            qualified legal advisor review it before publishing for your
            jurisdiction.
          </p>
        </div>

        <div className="trust-actions">
          <Link to="/terms" className="btn-outline">Terms & Conditions</Link>
          <Link to="/refund-policy" className="btn-outline">Refund Policy</Link>
          <Link to="/contact" className="btn">Contact Support</Link>
        </div>
      </div>
    </div>
  );
}