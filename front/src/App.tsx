import coursesData from "./data/courses.json";
import { isCourse } from "./w02/api.ts";
import { TimetableGrid } from "./components/TimetableGrid.tsx";

function App() {
  const courses = coursesData.filter(isCourse);

  return (
    <main className="w-full min-w-0 p-4">
      <h1 className="mb-4 text-2xl font-bold">
        時間割
      </h1>

      <TimetableGrid courses={courses} />
    </main>
  );
}

export default App;