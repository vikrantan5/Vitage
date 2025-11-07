import nodemailer from 'nodemailer';
import { Interview } from '../entities/Interview';
import { logger } from '../utils/logger';

const transporter = nodemailer.createTransporter({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

export const sendInterviewInvite = async (email: string, interview: Interview) => {
  try {
    const roomUrl = `${process.env.FRONTEND_URL}/room/${interview.roomToken}`;
    
    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: email,
      subject: `Interview Invitation: ${interview.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>You're invited to an interview!</h2>
          <p><strong>Title:</strong> ${interview.title}</p>
          <p><strong>Scheduled:</strong> ${interview.scheduledAt.toLocaleString()}</p>
          <p><strong>Duration:</strong> ${interview.durationMinutes} minutes</p>
          ${interview.instructions ? `<p><strong>Instructions:</strong> ${interview.instructions}</p>` : ''}
          
          <div style="margin: 30px 0;">
            <a href="${roomUrl}" 
               style="background-color: #4F46E5; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 6px; display: inline-block;">
              Join Interview Room
            </a>
          </div>
          
          <p style="color: #666; font-size: 14px;">
            Please join the room at the scheduled time. Make sure you have a stable internet connection 
            and your camera/microphone are working properly.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    logger.info(`Interview invite sent to ${email}`);
  } catch (error) {
    logger.error('Failed to send interview invite:', error);
    throw error;
  }
};

export const sendInterviewUpdate = async (email: string, interview: Interview, action: string) => {
  try {
    const roomUrl = `${process.env.FRONTEND_URL}/room/${interview.roomToken}`;
    
    const mailOptions = {
      from: process.env.FROM_EMAIL,
      to: email,
      subject: `Interview ${action}: ${interview.title}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Interview ${action}</h2>
          <p>Your interview "<strong>${interview.title}</strong>" has been ${action}.</p>
          
          ${action === 'rescheduled' ? `
            <p><strong>New Schedule:</strong> ${interview.scheduledAt.toLocaleString()}</p>
            <p><strong>Duration:</strong> ${interview.durationMinutes} minutes</p>
            
            <div style="margin: 30px 0;">
              <a href="${roomUrl}" 
                 style="background-color: #4F46E5; color: white; padding: 12px 24px; 
                        text-decoration: none; border-radius: 6px; display: inline-block;">
                Join Interview Room
              </a>
            </div>
          ` : ''}
          
          <p style="color: #666; font-size: 14px;">
            If you have any questions, please contact the interviewer.
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    logger.info(`Interview ${action} notification sent to ${email}`);
  } catch (error) {
    logger.error(`Failed to send interview ${action} notification:`, error);
    throw error;
  }
};