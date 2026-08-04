const DataService = require('../services/dataService');
const { sendEmail } = require('../services/emailService');

const runExpiryChecks = async () => {
  console.log('Scheduler: Checking for expiring items (licenses, insurance, fitness)...');
  
  try {
    const days30FromNow = new Date();
    days30FromNow.setDate(days30FromNow.getDate() + 30);
    const currentDate = new Date();

    // 1. Check Driver Licenses
    const drivers = await DataService.find('Driver');
    for (let driver of drivers) {
      const expDate = new Date(driver.licenseExpiry);
      const timeDiff = expDate.getTime() - currentDate.getTime();
      const diffDays = Math.ceil(timeDiff / (1000 * 3600 * 24));

      if (diffDays <= 30 && diffDays > 0) {
        const title = `License Expiring in ${diffDays} Days`;
        const msg = `Driver ${driver.name}'s commercial license (${driver.licenseNumber}) is set to expire on ${expDate.toLocaleDateString()}. Please coordinate a renewal.`;
        
        // Check if notification already exists to prevent duplicate spamming
        const exists = await DataService.findOne('Notification', { title });
        if (!exists) {
          await DataService.create('Notification', {
            type: 'License Expiry',
            title,
            message: msg
          });

          // Send Email
          await sendEmail({
            email: driver.email,
            subject: `TransitOps Alert: Commercial License Expiry Reminder`,
            message: msg,
            htmlMessage: `
              <h3>TransitOps Expiry Notification</h3>
              <p>Hi ${driver.name},</p>
              <p>This is an automated reminder that your license <strong>${driver.licenseNumber}</strong> will expire in <strong>${diffDays} days</strong> on ${expDate.toLocaleDateString()}.</p>
              <p>Please contact your Fleet Manager to submit renewal documents.</p>
              <br/>
              <p>Safe Travels,<br/>TransitOps Operations Team</p>
            `
          });
        }
      }
    }

    // 2. Check Vehicle Insurance Expiries
    const vehicles = await DataService.find('Vehicle');
    for (let vehicle of vehicles) {
      const insExpDate = new Date(vehicle.insuranceExpiry);
      const insTimeDiff = insExpDate.getTime() - currentDate.getTime();
      const insDiffDays = Math.ceil(insTimeDiff / (1000 * 3600 * 24));

      if (insDiffDays <= 30 && insDiffDays > 0) {
        const title = `Vehicle Insurance Expiring: ${vehicle.registrationNumber}`;
        const msg = `Insurance for vehicle ${vehicle.name} (${vehicle.registrationNumber}) will expire in ${insDiffDays} days on ${insExpDate.toLocaleDateString()}.`;

        const exists = await DataService.findOne('Notification', { title });
        if (!exists) {
          await DataService.create('Notification', {
            type: 'Insurance Expiry',
            title,
            message: msg
          });

          // Send email to fleet coordinator
          await sendEmail({
            email: 'fleet@transitops.com',
            subject: `TransitOps Alert: Insurance Expiry for Vehicle ${vehicle.registrationNumber}`,
            message: msg,
            htmlMessage: `
              <h3>TransitOps Compliance Notification</h3>
              <p>An insurance expiration warning has been triggered for:</p>
              <ul>
                <li><strong>Vehicle Name:</strong> ${vehicle.name}</li>
                <li><strong>Plate Number:</strong> ${vehicle.registrationNumber}</li>
                <li><strong>Expiration Date:</strong> ${insExpDate.toLocaleDateString()}</li>
                <li><strong>Days Remaining:</strong> ${insDiffDays} days</li>
              </ul>
              <p>Please renew the commercial policy to maintain operational compliance.</p>
            `
          });
        }
      }
    }
  } catch (err) {
    console.error('Scheduler: Error running expiry cron tasks:', err);
  }
};

module.exports = { runExpiryChecks };
