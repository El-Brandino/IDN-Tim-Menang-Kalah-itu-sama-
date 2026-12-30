<?php

namespace Tests\Feature;

use App\Models\Challenge;
use App\Models\ChallengeTestCase;
use App\Models\Chapter;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Submission;
use App\Models\User;
use App\Models\UserChallengeProgress;
use App\Models\UserCourseProgress;
use App\Models\UserLessonProgress;
use Database\Seeders\CourseSeeder;
use Database\Seeders\PythonChallengeSeeder;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Tests\TestCase;

class CurriculumSeederTest extends TestCase
{
    use LazilyRefreshDatabase;

    private const CHALLENGE_SLUGS = [
        'python-send-the-first-signal',
        'python-greet-the-world',
        'python-repair-the-scanner',
        'python-store-the-energy-reading',
        'python-set-the-character-sheet',
        'python-multiply-the-step-distance',
        'python-build-the-introduction',
        'python-combine-the-reserves',
        'python-convert-the-treasure',
        'python-the-baby-steps-trial',
    ];

    public function test_running_the_curriculum_seeders_twice_keeps_content_ids_and_counts_stable(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $this->fakeJudge0Probe();

        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        $python = Course::query()->where('slug', 'python')->firstOrFail();
        $chapterIds = Chapter::query()->where('course_id', $python->id)->orderBy('id')->pluck('id')->all();
        $lessonIds = Lesson::query()->whereIn('chapter_id', $chapterIds)->orderBy('id')->pluck('id')->all();
        $challengeIds = Challenge::query()->whereIn('lesson_id', $lessonIds)->orderBy('id')->pluck('id')->all();

        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        $this->assertSame(1, Course::query()->where('slug', 'python')->count());
        $this->assertSame($chapterIds, Chapter::query()->where('course_id', $python->id)->orderBy('id')->pluck('id')->all());
        $this->assertSame($lessonIds, Lesson::query()->whereIn('chapter_id', $chapterIds)->orderBy('id')->pluck('id')->all());
        $this->assertSame($challengeIds, Challenge::query()->whereIn('lesson_id', $lessonIds)->orderBy('id')->pluck('id')->all());
        $this->assertSame(4, Chapter::query()->where('course_id', $python->id)->count());
        $this->assertSame(30, Lesson::query()->whereIn('chapter_id', $chapterIds)->count());
        $this->assertSame(10, Challenge::query()->whereIn('lesson_id', $lessonIds)->count());
        $this->assertSame(17, ChallengeTestCase::query()->whereIn('challenge_id', $challengeIds)->count());
        $this->assertSame(10, Challenge::query()->whereIn('lesson_id', $lessonIds)->where('is_published', true)->count());

        $expectedSlugs = self::CHALLENGE_SLUGS;
        $actualSlugs = Challenge::query()->whereIn('lesson_id', $lessonIds)->pluck('slug')->all();
        sort($expectedSlugs);
        sort($actualSlugs);
        $this->assertSame($expectedSlugs, $actualSlugs);
    }

    public function test_legacy_challenges_without_slugs_are_adopted_and_keep_progress_and_submissions(): void
    {
        app(CourseSeeder::class)->run();
        $python = Course::query()->where('slug', 'python')->firstOrFail();
        $lesson = $python->chapters()->firstOrFail()->lessons()->firstOrFail();

        $legacy = Challenge::factory()->create([
            'lesson_id' => $lesson->id,
            'title' => 'Send the first signal',
            'slug' => null,
            'language' => 'python',
            'is_published' => true,
        ]);
        ChallengeTestCase::factory()->create([
            'challenge_id' => $legacy->id,
            'order_number' => 1,
            'expected_output' => 'stale output',
        ]);
        ChallengeTestCase::factory()->create([
            'challenge_id' => $legacy->id,
            'order_number' => 2,
            'expected_output' => 'stale extra output',
        ]);

        $user = User::factory()->create();
        $progress = UserChallengeProgress::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $legacy->id,
            'status' => 'completed',
            'attempts' => 1,
            'best_score' => 100,
            'completed_at' => now(),
        ]);
        $submission = Submission::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $legacy->id,
            'execution_status' => 'accepted',
            'score' => 100,
        ]);
        UserCourseProgress::factory()->create([
            'user_id' => $user->id,
            'course_id' => $python->id,
            'status' => 'in_progress',
            'progress_percentage' => 100,
        ]);

        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $this->fakeJudge0Probe();
        app(PythonChallengeSeeder::class)->run();

        $adopted = Challenge::query()->where('slug', 'python-send-the-first-signal')->firstOrFail();

        $this->assertSame($legacy->id, $adopted->id);
        $this->assertTrue($adopted->is_published);
        $this->assertSame(10, Challenge::query()->where('language', 'python')->count());
        $this->assertSame(1, $adopted->testCases()->count());
        $this->assertDatabaseHas('challenge_test_cases', [
            'challenge_id' => $legacy->id,
            'order_number' => 1,
            'expected_output' => 'Python online',
        ]);
        $this->assertDatabaseMissing('challenge_test_cases', [
            'challenge_id' => $legacy->id,
            'order_number' => 2,
        ]);
        $this->assertModelExists($progress);
        $this->assertModelExists($submission);
        $this->assertDatabaseHas('user_challenge_progress', [
            'id' => $progress->id,
            'challenge_id' => $legacy->id,
            'status' => 'completed',
        ]);
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $python->id,
            'progress_percentage' => 2,
            'status' => 'in_progress',
        ]);
    }

    public function test_stale_python_chapters_lessons_and_challenges_are_unpublished_without_deleting_progress(): void
    {
        app(CourseSeeder::class)->run();
        $python = Course::query()->where('slug', 'python')->firstOrFail();
        $firstChapter = $python->chapters()->firstOrFail();
        $user = User::factory()->create();

        $staleChapter = Chapter::factory()->create([
            'course_id' => $python->id,
            'order_number' => 99,
            'is_published' => true,
        ]);
        $staleLesson = Lesson::factory()->create([
            'chapter_id' => $staleChapter->id,
            'order_number' => 1,
            'is_published' => true,
        ]);
        $staleChallenge = Challenge::factory()->create([
            'lesson_id' => $staleLesson->id,
            'is_published' => true,
        ]);
        $extraLesson = Lesson::factory()->create([
            'chapter_id' => $firstChapter->id,
            'order_number' => 99,
            'is_published' => true,
        ]);
        $extraChallenge = Challenge::factory()->create([
            'lesson_id' => $extraLesson->id,
            'is_published' => true,
        ]);
        $lessonProgress = UserLessonProgress::factory()->create([
            'user_id' => $user->id,
            'lesson_id' => $staleLesson->id,
            'status' => 'completed',
            'completed_at' => now(),
        ]);
        $challengeProgress = UserChallengeProgress::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $staleChallenge->id,
            'status' => 'completed',
            'completed_at' => now(),
        ]);
        $submission = Submission::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $staleChallenge->id,
        ]);

        app(CourseSeeder::class)->run();

        $this->assertFalse($staleChapter->fresh()->is_published);
        $this->assertFalse($staleLesson->fresh()->is_published);
        $this->assertFalse($staleChallenge->fresh()->is_published);
        $this->assertFalse($extraLesson->fresh()->is_published);
        $this->assertFalse($extraChallenge->fresh()->is_published);
        $this->assertModelExists($lessonProgress);
        $this->assertModelExists($challengeProgress);
        $this->assertModelExists($submission);

        $chapterIds = Chapter::query()->where('course_id', $python->id)->pluck('id');
        $this->assertSame(4, Chapter::query()->where('course_id', $python->id)->where('is_published', true)->count());
        $this->assertSame(30, Lesson::query()->whereIn('chapter_id', $chapterIds)->where('is_published', true)->count());
    }

    public function test_python_challenge_seeder_unpublishes_stale_challenges_and_ignores_their_progress(): void
    {
        config(['judge0.enabled' => true, 'judge0.verified' => true, 'judge0.poll_interval_microseconds' => 0]);
        $this->fakeJudge0Probe();
        app(CourseSeeder::class)->run();
        app(PythonChallengeSeeder::class)->run();

        $python = Course::query()->where('slug', 'python')->firstOrFail();
        $firstLesson = $python->chapters()->firstOrFail()->lessons()->firstOrFail();
        $staleChallenge = Challenge::factory()->create([
            'lesson_id' => $firstLesson->id,
            'slug' => 'python-stale-trial',
            'title' => 'Stale trial',
            'language' => 'python',
            'is_published' => true,
        ]);
        $user = User::factory()->create();
        $progress = UserChallengeProgress::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $staleChallenge->id,
            'status' => 'completed',
            'completed_at' => now(),
        ]);
        $submission = Submission::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $staleChallenge->id,
        ]);
        UserCourseProgress::factory()->create([
            'user_id' => $user->id,
            'course_id' => $python->id,
            'status' => 'completed',
            'progress_percentage' => 100,
        ]);

        app(PythonChallengeSeeder::class)->run();

        $lessonIds = Lesson::query()
            ->whereIn('chapter_id', Chapter::query()->where('course_id', $python->id)->pluck('id'))
            ->pluck('id');
        $this->assertFalse($staleChallenge->fresh()->is_published);
        $this->assertModelExists($progress);
        $this->assertModelExists($submission);
        $this->assertSame(11, Challenge::query()->whereIn('lesson_id', $lessonIds)->count());
        $this->assertSame(10, Challenge::query()->whereIn('lesson_id', $lessonIds)->where('is_published', true)->count());
        $this->assertDatabaseHas('user_course_progress', [
            'user_id' => $user->id,
            'course_id' => $python->id,
            'progress_percentage' => 0,
            'status' => 'in_progress',
        ]);
    }

    public function test_legacy_courses_without_learner_data_are_deleted_when_the_curriculum_is_seeded(): void
    {
        app(CourseSeeder::class)->run();
        $legacy = $this->createLegacyCourse('javascript-legacy');
        $testCase = ChallengeTestCase::factory()->create(['challenge_id' => $legacy['challenge']->id]);

        app(CourseSeeder::class)->run();

        $this->assertModelMissing($legacy['course']);
        $this->assertModelMissing($legacy['chapter']);
        $this->assertModelMissing($legacy['lesson']);
        $this->assertModelMissing($legacy['challenge']);
        $this->assertModelMissing($testCase);
        $this->assertModelExists(Course::query()->where('slug', 'python')->firstOrFail());
    }

    public function test_legacy_courses_with_course_or_lesson_progress_are_archived_and_unpublished(): void
    {
        app(CourseSeeder::class)->run();
        $user = User::factory()->create();

        $courseProgressLegacy = $this->createLegacyCourse('javascript-progress');
        $courseProgress = UserCourseProgress::factory()->create([
            'user_id' => $user->id,
            'course_id' => $courseProgressLegacy['course']->id,
        ]);
        $lessonProgressLegacy = $this->createLegacyCourse('javascript-lessons');
        $lessonProgress = UserLessonProgress::factory()->create([
            'user_id' => $user->id,
            'lesson_id' => $lessonProgressLegacy['lesson']->id,
        ]);

        app(CourseSeeder::class)->run();

        $this->assertArchivedLegacyCourse($courseProgressLegacy);
        $this->assertArchivedLegacyCourse($lessonProgressLegacy);
        $this->assertModelExists($courseProgress);
        $this->assertModelExists($lessonProgress);
    }

    public function test_legacy_courses_with_challenge_progress_or_submissions_are_archived_and_unpublished(): void
    {
        app(CourseSeeder::class)->run();
        $user = User::factory()->create();

        $challengeProgressLegacy = $this->createLegacyCourse('javascript-challenges');
        $challengeProgress = UserChallengeProgress::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $challengeProgressLegacy['challenge']->id,
            'status' => 'completed',
            'completed_at' => now(),
        ]);
        $submissionLegacy = $this->createLegacyCourse('javascript-submissions');
        $submission = Submission::factory()->create([
            'user_id' => $user->id,
            'challenge_id' => $submissionLegacy['challenge']->id,
        ]);

        app(CourseSeeder::class)->run();

        $this->assertArchivedLegacyCourse($challengeProgressLegacy);
        $this->assertArchivedLegacyCourse($submissionLegacy);
        $this->assertModelExists($challengeProgress);
        $this->assertModelExists($submission);
    }

    public function test_archived_python_course_is_restored_when_the_curriculum_is_seeded(): void
    {
        app(CourseSeeder::class)->run();
        $python = Course::query()->where('slug', 'python')->firstOrFail();
        $python->forceFill(['is_published' => false, 'archived_at' => now()])->save();
        Chapter::query()->where('course_id', $python->id)->update(['is_published' => false]);
        Lesson::query()->whereIn('chapter_id', Chapter::query()->where('course_id', $python->id)->select('id'))->update(['is_published' => false]);

        app(CourseSeeder::class)->run();

        $python->refresh();
        $this->assertTrue($python->is_published);
        $this->assertNull($python->archived_at);
        $this->assertSame(4, Chapter::query()->where('course_id', $python->id)->where('is_published', true)->count());
        $this->assertSame(30, Lesson::query()->whereIn('chapter_id', Chapter::query()->where('course_id', $python->id)->pluck('id'))->where('is_published', true)->count());
    }

    /** @return array{course: Course, chapter: Chapter, lesson: Lesson, challenge: Challenge} */
    private function createLegacyCourse(string $slug): array
    {
        $course = Course::factory()->create([
            'slug' => $slug,
            'title' => 'Legacy '.$slug,
            'language' => 'javascript',
            'is_published' => true,
        ]);
        $chapter = Chapter::factory()->create(['course_id' => $course->id, 'is_published' => true]);
        $lesson = Lesson::factory()->create(['chapter_id' => $chapter->id, 'order_number' => 1, 'is_published' => true]);
        $challenge = Challenge::factory()->create(['lesson_id' => $lesson->id, 'language' => 'javascript', 'is_published' => true]);

        return compact('course', 'chapter', 'lesson', 'challenge');
    }

    /** @param array{course: Course, chapter: Chapter, lesson: Lesson, challenge: Challenge} $legacy */
    private function assertArchivedLegacyCourse(array $legacy): void
    {
        $this->assertModelExists($legacy['course']);
        $course = $legacy['course']->refresh();

        $this->assertFalse($course->is_published);
        $this->assertNotNull($course->archived_at);
        $this->assertFalse($legacy['chapter']->fresh()->is_published);
        $this->assertFalse($legacy['lesson']->fresh()->is_published);
        $this->assertFalse($legacy['challenge']->fresh()->is_published);
    }
}
