import nodemailer from 'nodemailer';
import pug from 'pug';
import { htmlToText } from 'html-to-text';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class Email {
  constructor(user, url) {
    this.to = user.email;
    this.firstName = user.name.split(' ')[0];
    this.url = url;
    this.from = `Your App <${process.env.EMAIL_FROM}>`;
  }

  newTransport() {
    if (process.env.NODE_ENV === 'production') {
      // Sendgrid
      return nodemailer.createTransport({
        service: 'SendGrid',
        auth: {
          user: process.env.SENDGRID_USERNAME,
          pass: process.env.SENDGRID_PASSWORD
        }
      });
    }

    // Mailtrap for development
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      auth: {
        user: process.env.EMAIL_USERNAME,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  async send(template, subject, context = {}) {
    // Render HTML based on pug template
    const html = pug.renderFile(
      path.join(__dirname, `../views/emails/${template}.pug`),
      { ...context, subject, firstName: this.firstName }
    );

    // Define email options
    const mailOptions = {
      from: this.from,
      to: this.to,
      subject,
      html,
      text: htmlToText(html)
    };

    // Create transport and send email
    await this.newTransport().sendMail(mailOptions);
  }

  async sendWelcome() {
    await this.send('welcome', 'Welcome to Your App!');
  }

  async sendPasswordReset() {
    await this.send(
      'passwordReset',
      'Your password reset token (valid for 30 minutes)'
    );
  }

  async sendVerification() {
    await this.send(
      'emailVerification',
      'Verify your email address (valid for 24 hours)'
    );
  }
}

export const sendEmail = async (options) => {
  try {
    const email = new Email(
      { email: options.email, name: options.context?.name || 'User' },
      options.context?.resetUrl || options.context?.verificationUrl || ''
    );
    
    await email.send(options.template, options.subject, options.context);
  } catch (error) {
    console.error('Email sending error:', error);
    throw new Error('There was an error sending the email. Please try again later.');
  }
};