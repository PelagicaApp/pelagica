import type { LibraryType } from '@/utils/itemTypes';
import {
    Clapperboard,
    MonitorPlay,
    Music,
    Video,
    Camera,
    Tv,
    ListMusic,
    BookOpen,
    Image,
    Film,
    Folder,
    Archive,
    Shapes,
} from 'lucide-react';

const JellyfinLibraryIcon = ({ libraryType }: { libraryType: LibraryType | undefined }) => {
    switch (libraryType) {
        case 'movies':
            return <Clapperboard />;

        case 'tvshows':
            return <MonitorPlay />;

        case 'music':
            return <Music />;

        case 'boxsets':
            return <Archive />;

        case 'musicvideos':
            return <Video />;

        case 'homevideos':
            return <Camera />;

        case 'livetv':
            return <Tv />;

        case 'playlists':
            return <ListMusic />;

        case 'books':
            return <BookOpen />;

        case 'photos':
            return <Image />;

        case 'mixed':
            return <Shapes />;

        case 'trailers':
            return <Film />;

        default:
            return <Folder />;
    }
};

export default JellyfinLibraryIcon;
