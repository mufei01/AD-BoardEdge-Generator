object frmBoardEdge: TfrmBoardEdge
  Left = 100
  Top = 60
  BorderStyle = bsDialog
  Caption = 'AD Board Edge Generator'
  ClientHeight = 830
  ClientWidth = 1120
  Color = clBtnFace
  Font.Charset = DEFAULT_CHARSET
  Font.Color = clWindowText
  Font.Height = -12
  Font.Name = 'Segoe UI'
  Font.Style = []
  OldCreateOrder = False
  Position = poScreenCenter
  Scaled = False
  Visible = False
  OnShow = BoardEdgeDialogShow
  FormKind = fkNormal
  PixelsPerInch = 96
  TextHeight = 15
  object pnlHeader: TPanel
    Left = 0
    Top = 0
    Width = 1120
    Height = 68
    BevelOuter = bvNone
    TabOrder = 4
    object lblTitle: TLabel
      Left = 22
      Top = 8
      Width = 540
      Height = 34
      Caption = 'AD Board Edge Generator'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = clWhite
      Font.Height = -27
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
    end
    object lblSubtitle: TLabel
      Left = 24
      Top = 43
      Width = 700
      Height = 18
      Caption = 'Breakaway process rails with circular positioning holes  |  Altium Designer 16+  |  mm'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 14737632
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = []
      ParentFont = False
      Transparent = True
    end
    object lblBadge: TLabel
      Left = 620
      Top = 25
      Width = 344
      Height = 21
      Alignment = taRightJustify
      Caption = 'LIVE PREVIEW   /   PROCESS-RAIL GENERATOR'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 14803184
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
    end
    object btnLanguage: TButton
      Left = 974
      Top = 18
      Width = 122
      Height = 30
      Caption = 'English'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = clWindowText
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      TabOrder = 0
      OnClick = BoardEdgeLanguageClick
    end
  end
  object pnlSettings: TPanel
    Left = 14
    Top = 80
    Width = 440
    Height = 694
    BevelOuter = bvNone
    TabOrder = 0
    object lblOuterSection: TLabel
      Left = 16
      Top = 12
      Width = 400
      Height = 18
      Caption = 'INNER BOARD SIZE (rails added outside)'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 10174458
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
    end
    object lblLength: TLabel
      Left = 16
      Top = 37
      Width = 270
      Height = 19
      Caption = 'Inner board length (X)'
      Transparent = True
    end
    object edtLength: TEdit
      Left = 300
      Top = 34
      Width = 84
      Height = 23
      TabOrder = 0
      Text = '110.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblLengthUnit: TLabel
      Left = 390
      Top = 37
      Width = 24
      Height = 19
      Caption = 'mm'
      Transparent = True
    end
    object lblWidth: TLabel
      Left = 16
      Top = 65
      Width = 270
      Height = 19
      Caption = 'Inner board width (Y)'
      Transparent = True
    end
    object edtWidth: TEdit
      Left = 300
      Top = 62
      Width = 84
      Height = 23
      TabOrder = 1
      Text = '60.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblWidthUnit: TLabel
      Left = 390
      Top = 65
      Width = 24
      Height = 19
      Caption = 'mm'
      Transparent = True
    end
    object lblRadius: TLabel
      Left = 16
      Top = 93
      Width = 270
      Height = 19
      Caption = 'Corner radius'
      Transparent = True
    end
    object edtRadius: TEdit
      Left = 300
      Top = 90
      Width = 84
      Height = 23
      TabOrder = 2
      Text = '2.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblRadiusUnit: TLabel
      Left = 390
      Top = 93
      Width = 24
      Height = 19
      Caption = 'mm'
      Transparent = True
    end
    object lblRailSection: TLabel
      Left = 16
      Top = 126
      Width = 400
      Height = 18
      Caption = 'PROCESS RAILS'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 10174458
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
    end
    object lblEdgeMode: TLabel
      Left = 16
      Top = 153
      Width = 190
      Height = 19
      Caption = 'Edge layout'
      Transparent = True
    end
    object cbEdgeMode: TComboBox
      Left = 180
      Top = 149
      Width = 238
      Height = 24
      Style = csDropDownList
      ItemIndex = 0
      TabOrder = 3
      Text = 'Top/Bottom rails'
      OnChange = BoardEdgeFieldChange
      Items.Strings = (
        'Top/Bottom rails'
        'Left/Right rails'
        'All four sides')
    end
    object lblTBRailWidth: TLabel
      Left = 16
      Top = 190
      Width = 282
      Height = 19
      Caption = 'Top/Bottom rail width (each)'
      Transparent = True
    end
    object edtTBRailWidth: TEdit
      Left = 300
      Top = 187
      Width = 84
      Height = 23
      TabOrder = 4
      Text = '6.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblTBRailWidthUnit: TLabel
      Left = 390
      Top = 190
      Width = 24
      Height = 19
      Caption = 'mm'
      Transparent = True
    end
    object lblLRRailWidth: TLabel
      Left = 16
      Top = 216
      Width = 282
      Height = 19
      Caption = 'Left/Right rail width (each)'
      Transparent = True
    end
    object edtLRRailWidth: TEdit
      Left = 300
      Top = 213
      Width = 84
      Height = 23
      TabOrder = 5
      Text = '6.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblLRRailWidthUnit: TLabel
      Left = 390
      Top = 216
      Width = 24
      Height = 19
      Caption = 'mm'
      Transparent = True
    end
    object lblTBInsetSection: TLabel
      Left = 16
      Top = 244
      Width = 408
      Height = 18
      Caption = 'TOP/BOTTOM MARK INSETS (X: left/right, Y: top/bottom, mm)'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 10174458
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
    end
    object lblTBInsetXHeader: TLabel
      Left = 112
      Top = 266
      Width = 120
      Height = 15
      Caption = 'X: left/right inset'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 6250335
      Font.Height = -11
      Font.Name = 'Segoe UI'
      Font.Style = []
      ParentFont = False
      Transparent = True
    end
    object lblTBInsetYHeader: TLabel
      Left = 250
      Top = 266
      Width = 130
      Height = 15
      Caption = 'Y: top/bottom inset'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 6250335
      Font.Height = -11
      Font.Name = 'Segoe UI'
      Font.Style = []
      ParentFont = False
      Transparent = True
    end
    object lblTopLeftInset: TLabel
      Left = 16
      Top = 284
      Width = 92
      Height = 19
      Caption = 'Top - left'
      Transparent = True
    end
    object edtTopLeftInset: TEdit
      Left = 112
      Top = 282
      Width = 56
      Height = 23
      TabOrder = 6
      Text = '5.000'
      OnChange = BoardEdgeFieldChange
    end
    object edtTopLeftYInset: TEdit
      Left = 250
      Top = 282
      Width = 56
      Height = 23
      TabOrder = 7
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object lblTopRightInset: TLabel
      Left = 16
      Top = 309
      Width = 92
      Height = 19
      Caption = 'Top - right'
      Transparent = True
    end
    object edtTopRightInset: TEdit
      Left = 112
      Top = 307
      Width = 56
      Height = 23
      TabOrder = 8
      Text = '5.000'
      OnChange = BoardEdgeFieldChange
    end
    object edtTopRightYInset: TEdit
      Left = 250
      Top = 307
      Width = 56
      Height = 23
      TabOrder = 9
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object lblBottomLeftInset: TLabel
      Left = 16
      Top = 334
      Width = 92
      Height = 19
      Caption = 'Bottom - left'
      Transparent = True
    end
    object edtBottomLeftInset: TEdit
      Left = 112
      Top = 332
      Width = 56
      Height = 23
      TabOrder = 10
      Text = '15.000'
      OnChange = BoardEdgeFieldChange
    end
    object edtBottomLeftYInset: TEdit
      Left = 250
      Top = 332
      Width = 56
      Height = 23
      TabOrder = 11
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object lblBottomRightInset: TLabel
      Left = 16
      Top = 359
      Width = 92
      Height = 19
      Caption = 'Bottom - right'
      Transparent = True
    end
    object edtBottomRightInset: TEdit
      Left = 112
      Top = 357
      Width = 56
      Height = 23
      TabOrder = 12
      Text = '5.000'
      OnChange = BoardEdgeFieldChange
    end
    object edtBottomRightYInset: TEdit
      Left = 250
      Top = 357
      Width = 56
      Height = 23
      TabOrder = 13
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object lblLRInsetSection: TLabel
      Left = 16
      Top = 388
      Width = 408
      Height = 18
      Caption = 'LEFT/RIGHT MARK INSETS (X: left/right, Y: top/bottom, mm)'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 10174458
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
    end
    object lblLRInsetXHeader: TLabel
      Left = 112
      Top = 410
      Width = 120
      Height = 15
      Caption = 'X: left/right inset'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 6250335
      Font.Height = -11
      Font.Name = 'Segoe UI'
      Font.Style = []
      ParentFont = False
      Transparent = True
    end
    object lblLRInsetYHeader: TLabel
      Left = 250
      Top = 410
      Width = 130
      Height = 15
      Caption = 'Y: top/bottom inset'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 6250335
      Font.Height = -11
      Font.Name = 'Segoe UI'
      Font.Style = []
      ParentFont = False
      Transparent = True
    end
    object lblLeftTopInset: TLabel
      Left = 16
      Top = 428
      Width = 92
      Height = 19
      Caption = 'Left - top'
      Transparent = True
    end
    object edtLeftTopXInset: TEdit
      Left = 112
      Top = 426
      Width = 56
      Height = 23
      TabOrder = 14
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object edtLeftTopInset: TEdit
      Left = 250
      Top = 426
      Width = 56
      Height = 23
      TabOrder = 15
      Text = '5.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblLeftBottomInset: TLabel
      Left = 16
      Top = 453
      Width = 92
      Height = 19
      Caption = 'Left - bottom'
      Transparent = True
    end
    object edtLeftBottomXInset: TEdit
      Left = 112
      Top = 451
      Width = 56
      Height = 23
      TabOrder = 16
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object edtLeftBottomInset: TEdit
      Left = 250
      Top = 451
      Width = 56
      Height = 23
      TabOrder = 17
      Text = '5.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblRightTopInset: TLabel
      Left = 16
      Top = 478
      Width = 92
      Height = 19
      Caption = 'Right - top'
      Transparent = True
    end
    object edtRightTopXInset: TEdit
      Left = 112
      Top = 476
      Width = 56
      Height = 23
      TabOrder = 18
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object edtRightTopInset: TEdit
      Left = 250
      Top = 476
      Width = 56
      Height = 23
      TabOrder = 19
      Text = '5.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblRightBottomInset: TLabel
      Left = 16
      Top = 503
      Width = 92
      Height = 19
      Caption = 'Right - bottom'
      Transparent = True
    end
    object edtRightBottomXInset: TEdit
      Left = 112
      Top = 501
      Width = 56
      Height = 23
      TabOrder = 20
      Text = '3.500'
      OnChange = BoardEdgeFieldChange
    end
    object edtRightBottomInset: TEdit
      Left = 250
      Top = 501
      Width = 56
      Height = 23
      TabOrder = 21
      Text = '15.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblHoleSection: TLabel
      Left = 16
      Top = 532
      Width = 400
      Height = 18
      Caption = 'TOOLING HOLES'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 10174458
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
    end
    object lblHoleDiameter: TLabel
      Left = 16
      Top = 556
      Width = 282
      Height = 19
      Caption = 'Tooling hole diameter'
      Transparent = True
    end
    object edtHoleDiameter: TEdit
      Left = 300
      Top = 552
      Width = 84
      Height = 23
      TabOrder = 22
      Text = '2.000'
      OnChange = BoardEdgeFieldChange
    end
    object lblHoleDiameterUnit: TLabel
      Left = 390
      Top = 556
      Width = 24
      Height = 19
      Caption = 'mm'
      Transparent = True
    end
    object lblDerived: TLabel
      Left = 16
      Top = 584
      Width = 408
      Height = 40
      AutoSize = False
      Caption = 'Positioning holes: 8    |    Hole diameter: 2.000 mm'#13#10'Current PCB outline: 100.00 x 80.00 mm'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 4271668
      Font.Height = -12
      Font.Name = 'Segoe UI'
      Font.Style = [fsBold]
      ParentFont = False
      Transparent = True
      WordWrap = True
    end
    object lblFootnote: TLabel
      Left = 16
      Top = 628
      Width = 408
      Height = 64
      AutoSize = False
      Caption = 'Each active rail gets two non-plated positioning holes, one near each end. Edge artwork is drawn on Mechanical 1 + Keep-Out.'
      Font.Charset = DEFAULT_CHARSET
      Font.Color = 6250335
      Font.Height = -11
      Font.Name = 'Segoe UI'
      Font.Style = []
      ParentFont = False
      Transparent = True
      WordWrap = True
    end
  end
  object imgPreview: TImage
    Left = 464
    Top = 80
    Width = 640
    Height = 694
    Stretch = False
    OnClick = BoardEdgePreviewClick
    OnMouseDown = BoardEdgePreviewMouseDown
    OnMouseMove = BoardEdgePreviewMouseMove
  end
  object lblStatus: TLabel
    Left = 16
    Top = 782
    Width = 794
    Height = 38
    AutoSize = False
    Caption = 'Ready.'
    Font.Charset = DEFAULT_CHARSET
    Font.Color = 1014940
    Font.Height = -12
    Font.Name = 'Segoe UI'
    Font.Style = [fsBold]
    ParentFont = False
    Transparent = False
    WordWrap = True
  end
  object btnGenerate: TButton
    Left = 918
    Top = 780
    Width = 186
    Height = 40
    Caption = 'Generate on PCB'
    Default = True
    Font.Charset = DEFAULT_CHARSET
    Font.Color = clWindowText
    Font.Height = -12
    Font.Name = 'Segoe UI'
    Font.Style = [fsBold]
    ParentFont = False
    TabOrder = 2
    OnClick = BoardEdgeGenerateClick
  end
  object btnClose: TButton
    Left = 828
    Top = 780
    Width = 82
    Height = 40
    Caption = 'Close'
    Cancel = True
    Font.Charset = DEFAULT_CHARSET
    Font.Color = clWindowText
    Font.Height = -12
    Font.Name = 'Segoe UI'
    Font.Style = []
    ParentFont = False
    TabOrder = 3
    OnClick = BoardEdgeCloseClick
  end
end
