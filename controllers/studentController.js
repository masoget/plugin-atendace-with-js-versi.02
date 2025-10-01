const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');
const Student = require('../models/Student');
const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const SVGtoPDF = require('svg-to-pdfkit');
const xlsx = require('xlsx');
const path = require('path');
const fs = require('fs');

// Get all students
exports.getAllStudents = async (req, res) => {
  try {
    const students = await Student.findAll({
      order: [['full_name', 'ASC']]
    });
    
    res.json({ students });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get student by ID
exports.getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findByPk(id);
    
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    res.json({ student });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Create student
exports.createStudent = async (req, res) => {
  try {
    const { nis, full_name, class_name, parent_phone } = req.body;
    
    // Generate unique ID
    const unique_id = uuidv4();
    
    // Check if NIS already exists
    const existingStudent = await Student.findOne({ where: { nis } });
    if (existingStudent) {
      return res.status(400).json({ message: 'NIS sudah digunakan' });
    }
    
    // Create student
    const student = await Student.create({
      unique_id,
      nis,
      full_name,
      class_name,
      parent_phone
    });
    
    res.status(201).json({
      message: 'Siswa berhasil ditambahkan',
      student
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update student
exports.updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const { nis, full_name, class_name, parent_phone } = req.body;
    
    const student = await Student.findByPk(id);
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    // Check if NIS already exists (excluding current student)
    const existingStudent = await Student.findOne({
      where: {
        nis,
        id: { [Op.ne]: id }
      }
    });
    if (existingStudent) {
      return res.status(400).json({ message: 'NIS sudah digunakan' });
    }
    
    // Update student
    student.nis = nis;
    student.full_name = full_name;
    student.class_name = class_name;
    student.parent_phone = parent_phone;
    await student.save();
    
    res.json({
      message: 'Data siswa berhasil diperbarui',
      student
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete student
exports.deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    
    const student = await Student.findByPk(id);
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    await student.destroy();
    
    res.json({ message: 'Siswa berhasil dihapus' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Generate QR Code for student
exports.generateQRCode = async (req, res) => {
  try {
    const { id } = req.params;
    
    const student = await Student.findByPk(id);
    if (!student) {
      return res.status(404).json({ message: 'Siswa tidak ditemukan' });
    }
    
    // Generate QR code
    const qrCode = await QRCode.toDataURL(student.unique_id);
    
    res.json({
      message: 'QR Code berhasil dibuat',
      qrCode,
      student: {
        id: student.id,
        nis: student.nis,
        full_name: student.full_name,
        class_name: student.class_name,
        parent_phone: student.parent_phone,
        unique_id: student.unique_id
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Import students from Excel file
exports.importStudentsFromExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'File Excel tidak ditemukan',
        success: false
      });
    }

    const filePath = req.file.path;
    
    // Read the Excel file
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(worksheet);

    // Validate required columns
    const requiredColumns = ['nis', 'full_name', 'class_name'];
    const missingColumns = requiredColumns.filter(col => !data[0] || !(col in data[0]));
    
    if (missingColumns.length > 0) {
      // Clean up file
      fs.unlinkSync(filePath);
      return res.status(400).json({
        message: `Kolom berikut wajib ada di file Excel: ${missingColumns.join(', ')}`,
        success: false
      });
    }

    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    // Process each row
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      
      try {
        // Validate required fields
        if (!row.nis || !row.full_name || !row.class_name) {
          errors.push(`Baris ${i + 2}: Data tidak lengkap. Kolom 'nis', 'full_name', dan 'class_name' wajib diisi.`);
          errorCount++;
          continue;
        }

        // Check if NIS already exists
        const existingStudent = await Student.findOne({ where: { nis: row.nis.toString() } });
        if (existingStudent) {
          errors.push(`Baris ${i + 2}: NIS ${row.nis} sudah terdaftar untuk siswa ${existingStudent.full_name}`);
          errorCount++;
          continue;
        }

        // Create student
        await Student.create({
          unique_id: uuidv4(),
          nis: row.nis.toString(),
          full_name: row.full_name,
          class_name: row.class_name,
          parent_phone: row.parent_phone || null
        });
        
        successCount++;
      } catch (error) {
        errors.push(`Baris ${i + 2}: Error saat menyimpan data - ${error.message}`);
        errorCount++;
      }
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    res.json({
      message: `Import selesai. ${successCount} data berhasil ditambahkan, ${errorCount} data gagal.`,
      success: true,
      summary: {
        success: successCount,
        errors: errorCount,
        details: errors
      }
    });

  } catch (error) {
    // Clean up file if exists
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting uploaded file:', unlinkError);
      }
    }
    
    res.status(500).json({
      message: 'Server error saat import file Excel',
      error: error.message,
      success: false
    });
  }
};

// Generate Excel template for student import
exports.downloadTemplate = (req, res) => {
  try {
    // Create a workbook
    const workbook = xlsx.utils.book_new();
    
    // Sample data for the template
    const templateData = [
      { nis: 'S001', full_name: 'Ahmad Rifai', class_name: 'X-A', parent_phone: '6281234567890' },
      { nis: 'S002', full_name: 'Budi Santoso', class_name: 'X-A', parent_phone: '6281234567891' },
      { nis: 'S003', full_name: 'Citra Dewi', class_name: 'X-B', parent_phone: '6281234567892' }
    ];
    
    // Create worksheet
    const worksheet = xlsx.utils.json_to_sheet(templateData);
    
    // Set column widths
    const colWidths = [
      { wch: 15 }, // nis
      { wch: 25 }, // full_name  
      { wch: 15 }, // class_name
      { wch: 20 }  // parent_phone
    ];
    worksheet['!cols'] = colWidths;
    
    // Add worksheet to workbook
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Template Import');
    
    // Generate filename with timestamp
    const filename = `template_import_siswa_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.xlsx`;
    const filePath = path.join(__dirname, '../tmp', filename);
    
    // Ensure tmp directory exists
    const tmpDir = path.join(__dirname, '../tmp');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }
    
    // Write file to disk
    xlsx.writeFile(workbook, filePath);
    
    // Send file to client
    res.download(filePath, filename, (err) => {
      if (err) {
        console.error('Error sending file:', err);
        // Delete file if there's an error
        try {
          fs.unlinkSync(filePath);
        } catch (deleteErr) {
          console.error('Error deleting temporary file:', deleteErr);
        }
        return;
      }
      
      // Delete file after download
      setTimeout(() => {
        try {
          fs.unlinkSync(filePath);
        } catch (deleteErr) {
          console.error('Error deleting temporary file:', deleteErr);
        }
      }, 1000); // Delete after 1 second to ensure download completion
    });
  } catch (error) {
    console.error('Error in downloadTemplate:', error);
    res.status(500).json({
      message: 'Server error saat membuat template',
      error: error.message
    });
  }
};

// Generate attendance cards PDF for all students
exports.generateAttendanceCards = async (req, res) => {
  try {
    // Get all students
    const students = await Student.findAll({
      order: [['class_name', 'ASC'], ['full_name', 'ASC']]
    });

    if (students.length === 0) {
      return res.status(404).json({
        message: 'Tidak ada data siswa untuk dicetak'
      });
    }

    // Create PDF document with 2.54cm margin (approximately 72 points per cm * 2.54)
    const MARGIN = 72 * 2.54; // 2.54cm in points
    const doc = new PDFDocument({
      size: 'A4',
      margin: MARGIN
    });

    // Set response headers for PDF download
    res.setHeader('Content-disposition', 'attachment; filename=Kartu_Absensi_Siswa.pdf');
    res.setHeader('Content-type', 'application/pdf');

    // Pipe PDF to response
    doc.pipe(res);

    // Set up constants for card dimensions
    const PAGE_WIDTH = doc.page.width - (MARGIN * 2);
    const PAGE_HEIGHT = doc.page.height - (MARGIN * 2);
    
    // Card dimensions (2 per row, 4 per column)
    const cardWidth = (PAGE_WIDTH - MARGIN) / 2;
    const cardHeight = (PAGE_HEIGHT - (MARGIN * 3)) / 4; // 4 cards vertically with margin spacing
    const horizontalSpacing = MARGIN / 2;
    const verticalSpacing = MARGIN / 2;

    let cardCount = 0;

    // Add title to first page
    doc.fontSize(24)
       .font('Helvetica-Bold')
       .fillColor('#2c3e50')
       .text('Kartu Absensi Siswa', MARGIN, MARGIN - 20, { align: 'center' });
       
    doc.fontSize(12)
       .font('Helvetica')
       .fillColor('#7f8c8d')
       .text(`Jumlah siswa: ${students.length}`, MARGIN, MARGIN + 15, { align: 'center' });

    for (const student of students) {
      // Calculate position for current card
      const col = cardCount % 2; // 2 columns
      const row = Math.floor(cardCount % 8 / 2); // 4 rows per page (2 cards per row * 4 rows = 8 per page)
      
      // Add new page if needed (after every 8 cards)
      if (cardCount > 0 && cardCount % 8 === 0) {
        doc.addPage();
      }
      
      // Calculate position considering the current page
      const currentPageCardIndex = cardCount % 8;
      const currentCol = currentPageCardIndex % 2;
      const currentRow = Math.floor(currentPageCardIndex / 2);
      
      // Calculate actual position
      const x = MARGIN + currentCol * (cardWidth + horizontalSpacing);
      const y = MARGIN + 50 + currentRow * (cardHeight + verticalSpacing);

      // Create card background with modern design
      doc.roundedRect(x, y, cardWidth, cardHeight, 10) // Rounded corners
         .fillColor('#ecf0f1')
         .fill()
         .stroke(false);

      // Add subtle border
      doc.roundedRect(x, y, cardWidth, cardHeight, 10)
         .lineWidth(1)
         .strokeColor('#bdc3c7')
         .stroke();

      // Add header with school info
      doc.fontSize(10)
         .font('Helvetica-Bold')
         .fillColor('#2980b9')
         .text('SMAN 1 SEKAYAM', x + 15, y + 15);

      // Add title
      doc.fontSize(14)
         .font('Helvetica-Bold')
         .fillColor('#2c3e50')
         .text('KARTU ABSENSI', x + 15, y + 30);

      // Add separator line
      doc.moveTo(x + 15, y + 48)
         .lineTo(x + cardWidth - 15, y + 48)
         .lineWidth(1)
         .strokeColor('#bdc3c7')
         .stroke();

      // Student information with modern styling
      doc.fontSize(9)
         .font('Helvetica')
         .fillColor('#34495e');

      // NIS
      doc.text('NIS', x + 15, y + 60)
         .fontSize(11)
         .font('Helvetica-Bold')
         .fillColor('#2c3e50')
         .text(student.nis, x + 15, y + 72);

      // Name
      doc.fontSize(9)
         .font('Helvetica')
         .fillColor('#34495e')
         .text('Nama', x + 15, y + 90)
         .fontSize(11)
         .font('Helvetica-Bold')
         .fillColor('#2c3e50')
         .text(student.full_name, x + 15, y + 102);

      // Class
      doc.fontSize(9)
         .font('Helvetica')
         .fillColor('#34495e')
         .text('Kelas', x + 15, y + 120)
         .fontSize(11)
         .font('Helvetica-Bold')
         .fillColor('#2c3e50')
         .text(student.class_name, x + 15, y + 132);

      // Generate QR code SVG for this student
      const qrCodeSVG = await QRCode.toString(student.unique_id, { 
        type: 'svg',
        width: 80,
        height: 80
      });

      // Draw QR code with a background
      const qrX = x + cardWidth - 105; // Position QR code on the right
      const qrY = y + 55;
      
      // QR code background
      doc.roundedRect(qrX - 5, qrY - 5, 90, 90, 5)
         .fillColor('#ffffff')
         .fill();
      
      // Draw QR code
      SVGtoPDF(doc, qrCodeSVG, qrX, qrY, { 
        width: 80, 
        height: 80 
      });

      // Add QR code label
      doc.fontSize(8)
         .font('Helvetica')
         .fillColor('#7f8c8d')
         .text('Scan untuk Absen', qrX + 5, qrY + 85, { align: 'center' });

      cardCount++;
    }

    // Finalize PDF
    doc.end();
    
  } catch (error) {
    console.error('Error generating attendance cards:', error);
    res.status(500).json({
      message: 'Server error saat membuat kartu absensi',
      error: error.message
    });
  }
};