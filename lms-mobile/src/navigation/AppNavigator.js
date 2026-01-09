import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthContext } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { View, ActivityIndicator, StyleSheet } from 'react-native';

// Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import ScannerScreen from '../screens/ScannerScreen';
import ResultScreen from '../screens/ResultScreen';
import SettingsScreen from '../screens/SettingsScreen';

// Student Screens
import StudentHomeScreen from '../screens/student/StudentHomeScreen';
import StudentCoursesScreen from '../screens/student/StudentCoursesScreen';
import StudentExamsScreen from '../screens/student/StudentExamsScreen';
import StudentGradesScreen from '../screens/student/StudentGradesScreen';
import StudentProfileScreen from '../screens/student/StudentProfileScreen';
import CourseEnrollmentScreen from '../screens/student/CourseEnrollmentScreen';

// Instructor Screens
import InstructorHomeScreen from '../screens/instructor/InstructorHomeScreen';
import InstructorCoursesScreen from '../screens/instructor/InstructorCoursesScreen';
import CourseDetailScreen from '../screens/instructor/CourseDetailScreen';
import CreateCourseScreen from '../screens/instructor/CreateCourseScreen';
import CreateExamScreen from '../screens/instructor/CreateExamScreen';
import EditExamScreen from '../screens/instructor/EditExamScreen';
import EnrollmentRequestsScreen from '../screens/instructor/EnrollmentRequestsScreen';

// Video Player
import VideoPlayerScreen from '../screens/VideoPlayerScreen';

// PDF Viewer
import PDFViewerScreen from '../screens/PDFViewerScreen';

// Week Screens
import CourseWeeksScreen from '../screens/CourseWeeksScreen';
import WeekDetailScreen from '../screens/WeekDetailScreen';
import AddPDFScreen from '../screens/AddPDFScreen';
import AddVideoScreen from '../screens/AddVideoScreen';
import AddYouTubeScreen from '../screens/AddYouTubeScreen';
import AddAssignmentScreen from '../screens/AddAssignmentScreen';
import SubmitAssignmentScreen from '../screens/SubmitAssignmentScreen';
import AssignmentSubmissionsScreen from '../screens/AssignmentSubmissionsScreen';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { t } = useTranslation();
  const { user, loading } = useContext(AuthContext);
  const { colors } = useContext(ThemeContext);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const getInitialRoute = () => {
    if (!user) return 'Login';
    if (user.role === 'student') return 'StudentHome';
    if (user.role === 'instructor') return 'InstructorHome';
    return 'Home';
  };

  return (
    <Stack.Navigator
      initialRouteName={getInitialRoute()}
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.primary,
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      {user ? (
        // Authenticated screens - Role based navigation
        user.role === 'student' ? (
          // Student screens
          <>
            <Stack.Screen 
              name="StudentHome" 
              component={StudentHomeScreen}
              options={{ title: t('student.home.title') }}
            />
            <Stack.Screen 
              name="StudentCourses" 
              component={StudentCoursesScreen}
              options={{ title: t('student.courses.title') }}
            />
            <Stack.Screen 
              name="StudentExams" 
              component={StudentExamsScreen}
              options={{ title: t('student.exams.title') }}
            />
            <Stack.Screen 
              name="StudentGrades" 
              component={StudentGradesScreen}
              options={{ title: t('student.grades.title') }}
            />
            <Stack.Screen 
              name="StudentProfile" 
              component={StudentProfileScreen}
              options={{ title: t('student.profile.title') }}
            />
            <Stack.Screen 
              name="Settings" 
              component={SettingsScreen}
              options={{ title: t('settings.title') }}
            />
            <Stack.Screen 
              name="VideoPlayer" 
              component={VideoPlayerScreen}
              options={{ 
                title: t('videoPlayer.title'),
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="PDFViewer" 
              component={PDFViewerScreen}
              options={{ 
                title: t('pdf.title'),
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="CourseDetail" 
              component={CourseDetailScreen}
              options={{ title: t('instructor.courses.courseDetail') }}
            />
            <Stack.Screen 
              name="CourseWeeks" 
              component={CourseWeeksScreen}
              options={{ title: t('weeks.title') }}
            />
            <Stack.Screen 
              name="WeekDetail" 
              component={WeekDetailScreen}
              options={{ title: t('weeks.weekDetail') }}
            />
            <Stack.Screen 
              name="SubmitAssignment" 
              component={SubmitAssignmentScreen}
              options={{ title: t('assignment.submit') }}
            />
            <Stack.Screen 
              name="CourseEnrollment" 
              component={CourseEnrollmentScreen}
              options={{ title: t('enrollment.availableCourses') }}
            />
          </>
        ) : user.role === 'instructor' ? (
          // Instructor screens
          <>
            <Stack.Screen 
              name="InstructorHome" 
              component={InstructorHomeScreen}
              options={{ title: t('instructor.home.title') }}
            />
            <Stack.Screen 
              name="InstructorCourses" 
              component={InstructorCoursesScreen}
              options={{ title: t('instructor.courses.title') }}
            />
            <Stack.Screen 
              name="CourseDetail" 
              component={CourseDetailScreen}
              options={{ title: t('instructor.courses.courseDetail') }}
            />
            <Stack.Screen 
              name="CreateCourse" 
              component={CreateCourseScreen}
              options={{ title: t('instructor.courses.createCourse') }}
            />
            <Stack.Screen 
              name="CreateExam" 
              component={CreateExamScreen}
              options={{ title: t('instructor.exams.createExam') }}
            />
            <Stack.Screen 
              name="EditExam" 
              component={EditExamScreen}
              options={{ title: t('instructor.exams.editExam') }}
            />
            <Stack.Screen 
              name="CourseWeeks" 
              component={CourseWeeksScreen}
              options={{ title: t('weeks.title') }}
            />
            <Stack.Screen 
              name="WeekDetail" 
              component={WeekDetailScreen}
              options={{ title: t('weeks.weekDetail') }}
            />
            <Stack.Screen 
              name="AddPDF" 
              component={AddPDFScreen}
              options={{ title: t('content.addPDF') }}
            />
            <Stack.Screen 
              name="AddVideo" 
              component={AddVideoScreen}
              options={{ title: t('content.addVideo') }}
            />
            <Stack.Screen 
              name="AddYouTube" 
              component={AddYouTubeScreen}
              options={{ title: t('content.addYouTube') }}
            />
            <Stack.Screen 
              name="AddAssignment" 
              component={AddAssignmentScreen}
              options={{ title: t('assignment.add') }}
            />
            <Stack.Screen 
              name="SubmitAssignment" 
              component={SubmitAssignmentScreen}
              options={{ title: t('assignment.submit') }}
            />
            <Stack.Screen 
              name="AssignmentSubmissions" 
              component={AssignmentSubmissionsScreen}
              options={{ title: t('assignment.submissions') }}
            />
            <Stack.Screen 
              name="Scanner" 
              component={ScannerScreen}
              options={{ title: t('scanner.title') }}
            />
            <Stack.Screen 
              name="Result" 
              component={ResultScreen}
              options={{ title: t('result.title') }}
            />
            <Stack.Screen 
              name="Settings" 
              component={SettingsScreen}
              options={{ title: t('settings.title') }}
            />
            <Stack.Screen 
              name="VideoPlayer" 
              component={VideoPlayerScreen}
              options={{ 
                title: t('videoPlayer.title'),
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="PDFViewer" 
              component={PDFViewerScreen}
              options={{ 
                title: t('pdf.title'),
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="EnrollmentRequests" 
              component={EnrollmentRequestsScreen}
              options={{ title: t('enrollment.pendingRequests') }}
            />
          </>
        ) : (
          // Admin screens
          <>
            <Stack.Screen 
              name="Home" 
              component={HomeScreen}
              options={{ title: t('home.welcome') }}
            />
            <Stack.Screen 
              name="Scanner" 
              component={ScannerScreen}
              options={{ title: t('scanner.title') }}
            />
            <Stack.Screen 
              name="Result" 
              component={ResultScreen}
              options={{ title: t('result.title') }}
            />
            <Stack.Screen 
              name="Settings" 
              component={SettingsScreen}
              options={{ title: t('settings.title') }}
            />
            <Stack.Screen 
              name="VideoPlayer" 
              component={VideoPlayerScreen}
              options={{ 
                title: t('videoPlayer.title'),
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="PDFViewer" 
              component={PDFViewerScreen}
              options={{ 
                title: t('pdf.title'),
                headerShown: false,
              }}
            />
            <Stack.Screen 
              name="CourseWeeks" 
              component={CourseWeeksScreen}
              options={{ title: t('weeks.title') }}
            />
            <Stack.Screen 
              name="WeekDetail" 
              component={WeekDetailScreen}
              options={{ title: t('weeks.weekDetail') }}
            />
            <Stack.Screen 
              name="AddPDF" 
              component={AddPDFScreen}
              options={{ title: t('content.addPDF') }}
            />
            <Stack.Screen 
              name="AddVideo" 
              component={AddVideoScreen}
              options={{ title: t('content.addVideo') }}
            />
            <Stack.Screen 
              name="AddYouTube" 
              component={AddYouTubeScreen}
              options={{ title: t('content.addYouTube') }}
            />
            <Stack.Screen 
              name="AddAssignment" 
              component={AddAssignmentScreen}
              options={{ title: t('assignment.add') }}
            />
            <Stack.Screen 
              name="SubmitAssignment" 
              component={SubmitAssignmentScreen}
              options={{ title: t('assignment.submit') }}
            />
            <Stack.Screen 
              name="AssignmentSubmissions" 
              component={AssignmentSubmissionsScreen}
              options={{ title: t('assignment.submissions') }}
            />
          </>
        )
      ) : (
        // Unauthenticated screens
        <>
          <Stack.Screen 
            name="Login" 
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Register" 
            component={RegisterScreen}
            options={{ title: t('auth.register') }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AppNavigator;

