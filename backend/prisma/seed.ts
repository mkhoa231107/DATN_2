// seed.ts
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // 1. Roles
  const roles = await Promise.all([
    prisma.role.create({ data: { name: 'admin' } }),
    prisma.role.create({ data: { name: 'hr' } }),
    prisma.role.create({ data: { name: 'manager' } }),
    prisma.role.create({ data: { name: 'employee' } }),
  ]);

  console.log('Roles created');

  // 2. Org Units
  const orgUnits = await Promise.all([
    prisma.orgUnit.create({ data: { name: 'Engineering', code: 'ENG' } }),
    prisma.orgUnit.create({ data: { name: 'Human Resources', code: 'HR' } }),
    prisma.orgUnit.create({ data: { name: 'Sales', code: 'SALES' } }),
    prisma.orgUnit.create({ data: { name: 'Marketing', code: 'MKT' } }),
    prisma.orgUnit.create({ data: { name: 'Finance', code: 'FIN' } }),
  ]);

  console.log('Org units created');

  // 3. Employees + Contracts
  const employeeData = [
    { code: 'EMP001', firstName: 'Nguyễn', lastName: 'Văn An', email: 'an.nguyen@company.com', phone: '0901234567', deptId: orgUnits[0].id },
    { code: 'EMP002', firstName: 'Trần', lastName: 'Thị Bình', email: 'binh.tran@company.com', phone: '0901234568', deptId: orgUnits[1].id },
    { code: 'EMP003', firstName: 'Lê', lastName: 'Minh Cường', email: 'cuong.le@company.com', phone: '0901234569', deptId: orgUnits[0].id },
    { code: 'EMP004', firstName: 'Phạm', lastName: 'Thu Duyên', email: 'duyen.pham@company.com', phone: '0901234570', deptId: orgUnits[2].id },
    { code: 'EMP005', firstName: 'Hoàng', lastName: 'Văn Em', email: 'em.hoang@company.com', phone: '0901234571', deptId: orgUnits[3].id },
    { code: 'EMP006', firstName: 'Đỗ', lastName: 'Thị Fân', email: 'fan.do@company.com', phone: '0901234572', deptId: orgUnits[4].id },
  ];

  const employees = [];
  for (const emp of employeeData) {
    const employee = await prisma.employee.create({
      data: {
        employeeCode: emp.code,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        phone: emp.phone,
        departmentId: emp.deptId,
        hireDate: new Date('2023-01-01'),
        status: 'active',
      },
    });

    // Create contract
    await prisma.employeeContract.create({
      data: {
        employeeId: employee.id,
        contractType: 'permanent',
        startDate: new Date('2023-01-01'),
        baseSalary: Math.floor(15000000 + Math.random() * 20000000),
        currency: 'VND',
        status: 'active',
      },
    });

    employees.push(employee);
  }

  console.log('Employees & contracts created');

  // 4. Users (password: password123)
  const hashedPassword = await bcrypt.hash('password123', 10);

  await Promise.all([
    prisma.user.create({
      data: {
        username: 'admin',
        email: 'admin@company.com',
        passwordHash: hashedPassword,
        roleId: roles[0].id,
        employeeId: employees[0].id,
      },
    }),
    prisma.user.create({
      data: {
        username: 'hr.manager',
        email: 'hr@company.com',
        passwordHash: hashedPassword,
        roleId: roles[1].id,
        employeeId: employees[1].id,
      },
    }),
    prisma.user.create({
      data: {
        username: 'team.manager',
        email: 'manager@company.com',
        passwordHash: hashedPassword,
        roleId: roles[2].id,
        employeeId: employees[2].id,
      },
    }),
    prisma.user.create({
      data: {
        username: 'employee1',
        email: 'emp1@company.com',
        passwordHash: hashedPassword,
        roleId: roles[3].id,
        employeeId: employees[3].id,
      },
    }),
  ]);

  console.log('Users created');

  // 5. Attendance Events (last 30 days)
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    for (const emp of employees) {
      const checkIn = new Date(date);
      checkIn.setHours(8, Math.floor(Math.random() * 30), 0, 0);

      const checkOut = new Date(date);
      checkOut.setHours(17, Math.floor(Math.random() * 60), 0, 0);

      await prisma.attendanceEvent.create({
        data: {
          employeeId: emp.id,
          checkInTime: checkIn,
          checkOutTime: checkOut,
          eventType: 'normal',
          location: 'Office',
        },
      });
    }
  }

  console.log('Attendance events created');

  // 6. Attendance Summary (monthly)
  const periods = ['2024-11', '2024-12'];
  for (const period of periods) {
    for (const emp of employees) {
      await prisma.attendanceSummary.create({
        data: {
          employeeId: emp.id,
          period,
          totalHours: 160 + Math.random() * 40,
          overtimeHours: Math.random() > 0.6 ? Math.random() * 20 : 0,
          lateMinutes: Math.floor(Math.random() * 120),
          workingDays: 22,
          absentDays: Math.random() > 0.8 ? 1 : 0,
        },
      });
    }
  }

  console.log('Attendance summary created');

  // 7. Leave Requests
  for (const emp of employees.slice(0, 4)) {
    await prisma.leaveRequest.createMany({
      data: [
        {
          employeeId: emp.id,
          leaveType: 'annual',
          startDate: new Date('2024-12-20'),
          endDate: new Date('2024-12-22'),
          days: 3,
          status: 'pending',
        },
        {
          employeeId: emp.id,
          leaveType: 'sick',
          startDate: new Date('2024-11-15'),
          endDate: new Date('2024-11-15'),
          days: 1,
          status: 'approved',
          approverId: employees[2].id,
          approvedAt: new Date(),
        },
      ],
    });
  }

  console.log('Leave requests created');

  // 8. Recruitment Jobs
  await Promise.all([
    prisma.recruitmentJob.create({
      data: {
        title: 'Senior Full-stack Developer',
        orgUnitId: orgUnits[0].id,
        status: 'open',
        openDate: new Date(),
        description: 'Looking for experienced full-stack developer...',
      },
    }),
    prisma.recruitmentJob.create({
      data: {
        title: 'HR Executive',
        orgUnitId: orgUnits[1].id,
        status: 'open',
        openDate: new Date(),
      },
    }),
  ]);

  console.log('Recruitment jobs created');

  // 9. Payroll Run + Items
  const payrollRun = await prisma.payrollRun.create({
    data: {
      periodStart: new Date('2024-11-01'),
      periodEnd: new Date('2024-11-30'),
      runDate: new Date(),
      status: 'finalized',
      totalAmount: 0,
    },
  });

  let totalPayrollAmount = 0;
  for (const emp of employees) {
    const contract = await prisma.employeeContract.findFirst({
      where: { employeeId: emp.id },
    });

    if (contract) {
      const base = Number(contract.baseSalary);
      const overtime = Math.random() > 0.5 ? base * 0.1 : 0;
      const total = base + overtime;

      await prisma.payrollItem.create({
        data: {
          payrollRunId: payrollRun.id,
          employeeId: emp.id,
          baseSalary: base,
          overtimePay: overtime,
          totalPay: total,
        },
      });

      totalPayrollAmount += total;
    }
  }

  await prisma.payrollRun.update({
    where: { id: payrollRun.id },
    data: { totalAmount: totalPayrollAmount },
  });

  console.log('Payroll created');

  // 10. Notifications
  for (const emp of employees.slice(0, 3)) {
    const user = await prisma.user.findUnique({ where: { employeeId: emp.id } });
    if (user) {
      await prisma.notification.create({
        data: {
          userId: user.id,
          type: 'payslip',
          title: 'Payslip Available',
          message: 'Your November payslip is now available',
          link: '/payroll/payslip',
        },
      });
    }
  }

  console.log('Notifications created');

  // 11. App Settings
  await prisma.appSetting.upsert({
    where: { key: 'company_name' },
    update: {},
    create: { key: 'company_name', value: 'ABC Technology Company', isPublic: true },
  });

  await prisma.appSetting.upsert({
    where: { key: 'working_hours_per_day' },
    update: {},
    create: { key: 'working_hours_per_day', value: '8', isPublic: true },
  });

  console.log('App settings created');
  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });