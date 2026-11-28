import { Component, Injector, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { NgxLoadingModule } from "ngx-loading";
import { CommonModule, DatePipe, NgFor, NgIf } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModal, NgbModule, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { RouterModule } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { AdminBreadcrumbComponent } from '../../../../shared/admin-breadcrumb/admin-breadcrumb.component';
import { ZaPaginationComponent } from '../../../../../../Shared/za-pagination/za-pagination.component';
import { ZaFiltersComponent } from '../../../../../../Shared/za-filters/za-filters.component';
import { ZaEmptyDataComponent } from '../../../../../../Shared/za-empty-data/za-empty-data.component';
import { ArabicDateWithTimePipe } from '../../../../../../Pipes/arabic-date-with-time.pipe';
import { RoleCheckerDirective } from '../../../../../../Directives/role-checker.directive';
import { FilterModel } from '../../../../../../Models/shared/FilterModel';
import { SearchReportModel } from '../../../../../../Models/shared/SearchReportModel';
import { PagingFilterModel } from '../../../../../../Models/shared/PagingFilterModel ';
import { SchoolStudentService } from '../../../../../../Services/school/school-student.service';
import { PdfDownloadService } from '../../../../../../Services/shared/pdf-download.service';
import { FormService } from '../../../../../../Services/shared/form.service';
import { AuthService } from '../../../../../../Auth/auth.service';
import { StudentSidepanelComponent } from './student-sidepanel/student-sidepanel.component';
import { StudentProfileModalComponent } from '../student-profile-modal/student-profile-modal.component';

import { StudentWithdrawalModalComponent } from '../student-withdrawal-modal/student-withdrawal-modal.component';

@Component({
  selector: 'app-student',
  standalone: true,
  imports: [AdminBreadcrumbComponent, ZaPaginationComponent, ZaFiltersComponent, ZaEmptyDataComponent,ArabicDateWithTimePipe,
    CommonModule, FormsModule, ReactiveFormsModule, NgbModule, RouterModule, RoleCheckerDirective,
    NgIf, NgFor, NgxLoadingModule],
  templateUrl: './student.component.html',
  styleUrl: './student.component.css',
  providers: [DatePipe]
})
export class StudentComponent implements OnDestroy {
  readonly studentStatuses = [
    { itemId: '1', itemKey: 'موجود' },
    { itemId: '2', itemKey: 'منسحب' },
    { itemId: '3', itemKey: 'محذوف' }
  ];
  selectedStatusIds: string[] = [];
  private listRequest?: Subscription;

  TitleList = ['مركز بشائر القرآن', 'إدارة الطلاب', 'الطلاب'];
  Results: any[] = [];
  FilterList: FilterModel[] = [];
  SearchReport: SearchReportModel = {
    reportType: 'StudentPdf',
    headers: [],
    filterItems: []
  };
  StudentHeaders: any[] = [];
  StudentId: any;
  ParentId: any;
  UserName: any;
  showLoader = false;
  isFilter = true;
  TotalCount = 0;
  RowCount = 25;
  PagingFilter: PagingFilterModel = {
    filterList: [],
    currentPage: 1,
    pageSize: 20
  }

  constructor(private schoolService: SchoolStudentService, private offcanvasService: NgbOffcanvas, private injector: Injector,
    private modalService: NgbModal, private pdfService: PdfDownloadService, private toaster: ToastrService, private datePipe: DatePipe
    , private formService: FormService, private authSerive: AuthService
  ) {

  }

  ngOnInit(): void {
    this.UserName = this.authSerive.userNameAr;
    this.GetAllStudentData();
    this.GetAllStudentFilter();
  }

  openUpdateStudentSidePanel(item: any, UpdateMode: boolean, DetailsMode: boolean) {
    const injector = Injector.create({
      providers: [
        { provide: 'StudentId', useValue: item.id },
        { provide: 'ParentId', useValue: item.parentId },
        { provide: 'StudentName', useValue: item.studentName },
        { provide: 'AcademicStage', useValue: item.academicStageName },
        { provide: 'UpdateMode', useValue: UpdateMode },
        { provide: 'DetailsMode', useValue: DetailsMode }
      ],
      parent: this.injector
    });

    const ref = this.offcanvasService.open(StudentSidepanelComponent, {
      injector: injector,
      position: 'end',
      panelClass: 'student-details-offcanvas'
    });

    ref.dismissed.subscribe((result: any) => {
      if (result?.reload == 'reload') {
        this.GetAllStudentData();
        this.GetAllStudentFilter();
      }
    });
  }

  openWithdrawal(enrollmentId: number) {
    if (!enrollmentId) {
      this.toaster.error('معرّف القيد الدراسي غير متاح. أعد تحميل قائمة الطلاب.');
      return;
    }
    const ref = this.modalService.open(StudentWithdrawalModalComponent, {
      size: 'xl', centered: true, scrollable: true, backdrop: 'static', keyboard: false, ariaLabelledBy: 'student-withdrawal-title'
    });
    ref.componentInstance.enrollmentId = enrollmentId;
    ref.componentInstance.previewMode = true;
    ref.closed.subscribe(changed => {
      if (changed) {
        this.GetAllStudentData();
        this.GetAllStudentFilter();
      }
    });
  }

  openStudentProfile(item: any) {
    const ref = this.modalService.open(StudentProfileModalComponent, {
      size: 'xl',
      centered: true,
      scrollable: true,
      windowClass: 'student-profile-modal-window'
    });

    ref.componentInstance.studentId = item.id;
    ref.componentInstance.parentId = item.parentId;
    ref.closed.subscribe(result => {
      if (result?.action === 'edit' && item.studentStatusId == 1) {
        this.openUpdateStudentSidePanel(item, true, false);
      }
    });
  }

  DownloadPdfProfile(item: any) {
    const report: SearchReportModel = {
      reportType: 'StudentProfilePdf',
      queryString: [
        { key: 'StudentId', value: item.id.toString() }
      ]
    };
    const today = this.datePipe.transform(new Date(), 'dd-MM-yyyy');
    const fileName = 'ملف الطالب_' + item.studentName + '_' + today;

    this.showLoader = true;
    this.pdfService.DownloadFile(report, fileName + '.pdf').subscribe({
      next: () => {
        this.showLoader = false;
      },
      error: () => {
        this.showLoader = false;
        this.toaster.error('تعذر طباعة ملف الطالب');
      }
    });
  }

  openDeleteItemModal(content: any, item: any) {
    this.StudentId = item.id;
    this.ParentId = item.parentId;
    this.modalService.open(content, {
      size: 'md',
      scrollable: true,
      centered: true
    });
  }

  OpenPdfFileItemModal(content: any) {
    this.SearchReport.headers = this.pdfService.ConverHeaderToPDFModel(this.StudentHeaders);
    this.RowCount = 15;
    this.modalService.open(content, {
      size: 'lg',
      scrollable: true,
      centered: true
    });
  }



  GetAllStudentData() {
    this.showLoader = true;
    this.listRequest?.unsubscribe();
    this.listRequest = this.schoolService.GetAllStudentData(this.PagingFilter).subscribe(data => {
      this.showLoader = false;
      this.Results = data.results.table;
      this.StudentHeaders = data.results.table1;
      this.TotalCount = data.totalCount;
    });
  }

  GetAllStudentFilter() {
    this.schoolService.GetAllStudentFilter(this.PagingFilter).subscribe(data => {
      this.FilterList = data.results.filter(group => group.categoryName !== 'StudentStatus');
    });
  }

  PageChange(obj: any) {
    this.PagingFilter.currentPage = obj.page;
    this.GetAllStudentData();
  }

  ngOnDestroy() {
    this.listRequest?.unsubscribe();
  }

  toggleStatus(id?: string) {
    if (!id) {
      this.selectedStatusIds = [];
    } else if (this.selectedStatusIds.includes(id)) {
      this.selectedStatusIds = this.selectedStatusIds.filter(selected => selected !== id);
    } else {
      this.selectedStatusIds = [...this.selectedStatusIds, id];
    }
    this.FilterChecked(this.PagingFilter.filterList.filter(filter => filter.categoryName !== 'StudentStatus'));
  }

  FilterChecked(filterList: FilterModel[]) {
    const statusFilters = this.studentStatuses.filter(status => this.selectedStatusIds.includes(status.itemId))
      .map(status => ({ ...status, categoryName: 'StudentStatus', categoryDisplayName: 'حالة الطالب', filterType: 'Checkbox' }));
    this.PagingFilter.filterList = [...filterList, ...statusFilters];
    this.SearchReport.filterItems = this.PagingFilter.filterList;
    this.PagingFilter.currentPage = 1;
    this.GetAllStudentData();
  }

  NumbersOnly(key: any) {
    return this.formService.NumbersOnly(key);
  }

  DeleteItem() {
    this.showLoader = true;
    this.schoolService.DeleteStudent(this.ParentId,this.StudentId).subscribe(data => {
      if (data.isSuccess) {
        this.toaster.success(data.message);
        this.GetAllStudentData();
        this.GetAllStudentFilter();
        this.modalService.dismissAll();
      }
      else
        this.toaster.error(data.message);
      this.showLoader = false;
    })
  }

  DownloadPdfFile() {
    if (this.Results.length == 0) {
      this.toaster.warning('لا يوجد بيانات للتنزيل');
      return;
    }

    let checked = this.SearchReport.headers.filter(i => i.isSelected);
    let isAllowSummation = this.SearchReport.headers.filter(i => i.isAllowSummation);
    if (isAllowSummation.length > 1) {
      this.toaster.warning('لا يمكن اختيار جمع قيم العامود الا لعامود واحد فقط');
      return;
    }

    if (checked.length == 0) {
      this.toaster.warning('اختر عامود واحد على الاقل');
      return;
    }

    if (checked.length > 6) {
      this.toaster.warning('لا يمكن اختيار أكثر من 6 أعمدة');
      return;
    }

    if (this.RowCount == 0 || !this.RowCount) {
      this.toaster.warning('أدخل عدد الاسطر');
      return;
    }

    let today = this.datePipe.transform(new Date(), 'yyyy-MM-dd');
    let fileName = 'الحالات' + '_' + today;
    this.SearchReport.headers = this.SearchReport.headers.filter(i => i.isSelected);
    this.SearchReport.rowCount = this.RowCount;
    this.SearchReport.reportType = 'FamilyStatusPdf';
    this.showLoader = true;
    this.pdfService.DownloadFile(this.SearchReport, fileName + '.pdf').subscribe(data => {
      this.showLoader = false;
    });
    this.modalService.dismissAll();
  }

  DownloadExcelFile() {
    if (this.Results.length == 0) {
      this.toaster.warning('لا يوجد بيانات للتنزيل');
      return;
    }

    let today = this.datePipe.transform(new Date(), 'yyyy-MM-dd');
    let fileName = 'الطلاب' + '_' + today;
    this.SearchReport.headers = this.pdfService.ConverHeaderToPDFModel(this.StudentHeaders);
    this.SearchReport.userName = this.UserName;
    this.SearchReport.reportType = 'FamilyStatusExcel';
    this.showLoader = true;
    this.pdfService.DownloadFile(this.SearchReport, fileName + '.xlsx').subscribe(data => {
      this.showLoader = false;
    });
  }
}
