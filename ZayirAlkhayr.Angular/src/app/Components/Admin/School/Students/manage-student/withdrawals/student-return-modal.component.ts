import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { SchoolStudentService } from '../../../../../../Services/school/school-student.service';
import { StudentReturnPreview, WithdrawnStudent, settlementStatuses } from '../../../../../../Models/school/student/StudentWithdrawal';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-return-modal.component.html',
  host: { dir: 'rtl' }
})
export class StudentReturnModalComponent implements OnInit, OnDestroy {
  @Input() student: WithdrawnStudent;
  preview?: StudentReturnPreview;
  stages: StudentReturnPreview['stages'] = [];
  stageId?: number;
  reason = '';
  error = '';
  loading = false;
  saving = false;
  readonly statuses = settlementStatuses;
  private read?: Subscription;

  constructor(public modal: NgbActiveModal, private service: SchoolStudentService, private toast: ToastrService) {}
  ngOnInit() { this.load(); }
  ngOnDestroy() { this.read?.unsubscribe(); }

  load() {
    this.read?.unsubscribe();
    this.preview = undefined;
    this.error = '';
    this.loading = true;
    this.read = this.service.previewReturn(this.student.enrollmentId, this.stageId).subscribe({
      next: r => {
        this.loading = false;
        if (!r.isSuccess) { this.error = r.message; return; }
        this.preview = r.results;
        this.stages = r.results.stages;
        this.stageId = r.results.stageId;
      },
      error: () => { this.loading = false; this.error = 'تعذر تحميل المعاينة.'; }
    });
  }

  confirm() {
    if (!this.preview || this.saving || !this.reason.trim()) return;
    this.saving = true;
    this.service.confirmReturn(this.preview, this.reason.trim()).subscribe({
      next: r => {
        this.saving = false;
        if (r.isSuccess) { this.toast.success('تم إرجاع الطالب إلى المدرسة.'); this.modal.close(true); }
        else { this.preview = undefined; this.error = r.message; }
      },
      error: () => { this.toast.error('تعذر التحقق من الحفظ. حدّث القائمة قبل إعادة المحاولة.'); this.modal.close(true); }
    });
  }
}
