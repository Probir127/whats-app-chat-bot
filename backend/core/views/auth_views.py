from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from ..serializers import UserSerializer, TeamMemberSerializer
from ..models import TeamMember

class LoginView(TokenObtainPairView):
    pass

class RefreshView(TokenRefreshView):
    pass

class MeView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        user_serializer = UserSerializer(request.user)
        try:
            team_member = TeamMember.objects.get(user=request.user)
            member_serializer = TeamMemberSerializer(team_member)
            return Response({
                'user': user_serializer.data,
                'team_member': member_serializer.data
            })
        except TeamMember.DoesNotExist:
            return Response({'user': user_serializer.data, 'team_member': None})
